import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassPoint } from "./IMassPoint";
import type { IMassWorld } from "./IMassWorld";
import { leanMass } from "./leanMass";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { readMassCourses } from "./readMassCourses";

const ZERO = { x: 0, y: 0, z: 0 } as const;

interface IClosingSample {
  readonly second: number;
  readonly rate: number;
  readonly place: number;
  readonly speed: number;
}

function makeWorld(near: number = 1e-12): IMassWorld {
  return {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity: { x: 0, y: -9.81, z: 0 },
    fall: 9.81,
    tolerance: 1e-4,
    near,
    fine: near,
    close: 1e-6,
  };
}

function makeCourse(inner: IAutoMovieStagedCurve): IMassCourse {
  return {
    stretches: [
      {
        source: {
          phase: 0,
          interval: { start: 0, end: 1 },
          mass: 70,
          applied: [],
          inner,
          contacts: [
            {
              at: {
                relation: 0,
                normal: { x: 0, y: 1, z: 0 },
                corners: [
                  { x: -0.2, y: 0, z: -0.2 },
                  { x: 0.2, y: 0, z: -0.2 },
                  { x: 0.2, y: 0, z: 0.2 },
                  { x: -0.2, y: 0, z: 0.2 },
                ],
                habit: null,
                friction: 0.8,
                most: null,
                pull: 0,
                share: null,
                force: null,
              },
              moves: null,
            },
          ],
        },
        begin: 0,
        end: 1,
        joins: [],
        pushes: [],
        holders: [],
        law: "borne",
      },
    ],
    start: { place: { x: 0, y: 1, z: 0 }, rate: ZERO },
    end: { place: { x: 0, y: 1, z: 0 }, rate: ZERO },
    wants: [],
    base: null,
  };
}

test("a mass that goes from one support to the next outlines each of them once at a second", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const [first] = course.stretches;
  // Each step lies 0.2 m further on, so two supports that follow each other share half of their length.
  const stretches: IMassCourse["stretches"] = [0, 1, 2].map((step) => ({
    ...first!, begin: step, end: step + 1,
    source: {
      ...first!.source, phase: step, interval: { start: step, end: step + 1 }, inner: null,
      contacts: first!.source.contacts.map((contact) => ({
        ...contact, at: { ...contact.at, corners: contact.at.corners.map((corner) => ({ ...corner, z: corner.z + 0.2 * step })) },
      })),
    },
  }));
  const asked: string[] = [];
  const leans = leanMass(
    { ...course, stretches, end: { place: { x: 0, y: 1, z: 0.4 }, rate: ZERO } },
    makeWorld(),
    (second, side) => {
      asked.push(`${second}/${side}`);
      return [];
    },
  );
  assert.ok(leans.every((lean) => lean !== null));
  assert.deepEqual([...asked].sort(), [...new Set(asked)].sort());
});

test.each([
  { name: "rest", rate: 0, half: 0.2 },
  { name: "rest on a short foot", rate: 0, half: 0.045 },
  { name: "a speed that carries it beyond its place", rate: 0.5, half: 0.2 },
])("a mass sets off from $name as it stands there, gets to its place and keeps the load on its support", ({ rate, half }): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const [place, wished]: readonly [number, number] = [0.1, 1];
  const [lean]: readonly (IMassLean | null)[] = leanMass({
    ...course,
    stretches: course.stretches.map((stretch) => ({
      ...stretch, end: 2,
      source: {
        ...stretch.source, interval: { start: 0, end: 2 }, inner: null,
        // The support reaches as far beyond the place that is wanted as it does behind the begin.
        contacts: stretch.source.contacts.map((contact) => ({
          ...contact, at: { ...contact.at, corners: contact.at.corners.map(({ x, y, z }) => ({ x, y, z: z < 0 ? -half : place + half })) },
        })),
      },
    })),
    start: { ...course.start, rate: { ...ZERO, z: rate } },
    end: null,
    wants: [{ second: wished, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place }] }],
  }, world, (): [] => []);
  assert.ok(lean);
  const begun: IMassPoint = lean.read(0, "right");
  assert.ok(Math.abs(begun.rate.z - rate) < world.tolerance, `it begins with ${begun.rate.z} m/s`);
  assert.ok(Math.abs(lean.read(wished, "left").place.z - place) < world.tolerance, `it gets to ${lean.read(wished, "left").place.z} m`);
  const beside: number = 1e-5;
  const loads: readonly number[] = Array.from({ length: 80 }, (_, index) => {
    const second: number = (index + 0.5) / 40;
    const bend: number = (lean.read(second + beside, "left").rate.z - lean.read(second - beside, "right").rate.z) / (2 * beside);
    return lean.read(second, "left").place.z - bend / world.fall;
  });
  assert.ok(loads.every((load) => load > -half - world.tolerance && load < place + half + world.tolerance), JSON.stringify(loads));
});

test("as a mass sinks and rises each change of lift acts on the loads that steer it", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const [lean] = leanMass({
    ...course,
    end: null,
    wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place: 0.06 }] }],
  }, world, () => [], {
    seconds: [0, 0.5, 1],
    read: (second) => {
      // An eighth of a metre in half a second. The acceleration ranges from -3 to 3 m/s².
      const t: number = Math.min(second, 1 - second);
      return {
        place: { ...ZERO, y: 1 - 1.5 * t * t + 2 * t * t * t },
        rate: { ...ZERO, y: (6 * t * t - 3 * t) * (second < 0.5 ? 1 : -1) },
      };
    },
  });
  assert.ok(lean);
  const start: IMassPoint = lean.read(0, "right");
  const middle: IMassPoint = lean.read(0.5, "left");
  assert.ok(Math.abs(start.rate.z) < world.tolerance, `begins with ${start.rate.z} m/s`);
  assert.ok(Math.abs(middle.place.z - 0.06) < world.tolerance, `reaches ${middle.place.z} m`);
});

test("a mass gets to each place where it is wanted, though its way slows down there", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const height: number = 0.52;
  // Straight ways between these places would cut the corner at 3 s by 0.02 m.
  const places: readonly (readonly [second: number, place: number])[] = [[3, 0.96], [3.555, 1.04]];
  const [lean]: readonly (IMassLean | null)[] = leanMass({
    ...course,
    stretches: course.stretches.map((stretch) => ({
      ...stretch, end: 5,
      source: {
        ...stretch.source, interval: { start: 0, end: 5 }, inner: null,
        contacts: stretch.source.contacts.map((contact) => ({
          ...contact, at: { ...contact.at, corners: contact.at.corners.map(({ x, y, z }) => ({ x, y, z: z < 0 ? -0.2 : 1.3 })) },
        })),
      },
    })),
    start: { place: { x: 0, y: height, z: 0 }, rate: { ...ZERO, z: 0.32 } },
    end: null,
    wants: places.map(([second, place]) => ({ second, rank: 1, weight: 1, along: [{ direction: { ...ZERO, z: 1 }, place }] })),
  }, world, (): [] => []);
  assert.ok(lean);
  for (const [second, place] of places)
    assert.ok(Math.abs(lean.read(second, "left").place.z - place) <= world.tolerance, `it is at ${lean.read(second, "left").place.z} m at ${second} s`);
});

test("a mass that falls behind its supports still gets as far aside as is wanted", (): void => {
  const course: IMassCourse = makeCourse({
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  });
  const world: IMassWorld = makeWorld();
  const at = (x: number): IMassPoint => ({ place: { x, y: 0.84, z: -0.2 }, rate: ZERO });
  const [lean]: readonly (IMassLean | null)[] = leanMass({
    ...course,
    stretches: course.stretches.map((stretch) => ({
      ...stretch, end: 1,
      source: {
        ...stretch.source, interval: { start: 0, end: 1 }, inner: null,
        contacts: stretch.source.contacts.map((contact) => ({
          ...contact, at: { ...contact.at, corners: [[-0.175, -0.125], [0.175, -0.125], [0.175, 0.2], [-0.175, 0.2]].map(([x, z]) => ({ x: x!, y: 0, z: z! })) },
        })),
      },
    })),
    start: at(0), end: at(0.05),
    wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...ZERO, x: 1 }, place: 0.04 }, { direction: { ...ZERO, z: 1 }, place: -0.2 }] }],
  }, world, (): [] => []);
  assert.ok(lean);
  // Its heels end 0.075 m ahead of it, so it cannot be so far behind, but nothing keeps it from going aside.
  const { x }: IAutoMovieVector3 = lean.read(0.5, "left").place;
  assert.ok(Math.abs(x - 0.04) <= world.tolerance, `it is at ${x} m`);
});

describe("leanMass analytical load parabola", (): void => {
  test("a terminal rate leaves the other axis and a known successor alone", (): void => {
    const source: IMassCourse = makeCourse({
      kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
    });
    const world: IMassWorld = makeWorld();
    const start: AutoMovieKinematicsMassMovement.IState = { centre: source.start.place, velocity: ZERO };
    const direction: IAutoMovieVector3 = { ...ZERO, x: 1 };
    const [course]: readonly (IMassCourse | null)[] = readMassCourses([{
      bodies: Int32Array.of(0),
      phases: [source.stretches[0]!.source],
      start, end: null,
      wishes: [
        { second: 1, statement: 0, rank: 1, weight: 1, along: [{ direction, place: 0, rate: 0.1 }] },
        { second: 1, statement: 1, rank: 2, weight: 1, along: [{ direction, place: 0, rate: -1 }] },
      ],
    }], [], [true], world, []);
    assert.ok(course);
    const [moving]: readonly (IMassLean | null)[] = leanMass(course, world, (): [] => []);
    const [known]: readonly (IMassLean | null)[] = leanMass({ ...course, end: source.end }, world, (): [] => []);
    assert.ok(moving && known);
    const { place, rate }: IMassPoint = moving.read(1, "left");
    // A terminal condition fixes the divergent component, not two independent
    // values when the prescribed pressure cannot satisfy both.
    assert.ok(Math.abs(place.x * Math.sqrt(world.fall) + rate.x - 0.1) < 1e-12);
    assert.equal(place.z, 0);
    assert.equal(rate.z, 0);
    assert.deepEqual(known.read(1, "left"), { place: ZERO, rate: ZERO });
  });

  test("a terminal rate carries steady motion through the last support", (): void => {
    const source: IMassCourse = makeCourse({
      kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
    });
    // The pressure moves uniformly under the centre. The centre can follow
    // without accelerating, including when the last key is still moving.
    const results: readonly IClosingSample[] = [0.1, -0.08].flatMap((rate: number): IClosingSample[] => {
      const along: readonly AutoMovieKinematicsMassMovement.IAlong[] = [{ direction: { ...ZERO, z: 1 }, place: rate, rate }];
      const [lean]: readonly (IMassLean | null)[] = leanMass({
        ...source,
        start: { ...source.start, rate: { ...ZERO, z: rate } },
        end: null,
        wants: [{ second: 1, rank: 1, weight: 1, along }],
      }, makeWorld(), (): [] => []);
      assert.ok(lean);
      return [0, 0.5, 1].map((second: number): IClosingSample => {
        const point: IMassPoint = lean.read(second, second === 1 ? "left" : "right");
        return { second, rate, place: point.place.z, speed: point.rate.z };
      });
    });
    assert.ok(results.every(({ second, rate, place, speed }: IClosingSample): boolean =>
      Math.abs(place - rate * second) < 1e-12 && Math.abs(speed - rate) < 1e-12), JSON.stringify(results));
  });

  test("never blows up when inner angular momentum has a rate jump near a merged knot or a tiny knot span", (): void => {
    // Piece 0: [0, 0.5] constant rate 0;
    // Piece 1: [0.5, 0.5 + 5e-13] tiny piece dropped by listCuts (`<= near`) with jump in rate;
    // Piece 2: [0.5 + 5e-13, 0.5 + 1e-6] very short piece with moderate rate/curvature;
    // Piece 3: [0.5 + 1e-6, 1.0] smooth continuation.
    const inner: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 0.5, 0.5 + 5e-13, 0.5 + 1e-6, 1.0),
      coefficients: Float64Array.of(
        // piece 0: L(u) = 0
        0, 0, 0, 0,
        0, 0, 0, 0,
        0, 0, 0, 0,
        // piece 1 (dropped by listCuts): sharp impulse jump in rate
        0, 20, 0, 0,
        0, 0, 0, 0,
        0, -15, 0, 0,
        // piece 2 (1e-6 s span): smooth cubic with modest rate & curvature
        0, 2, 1, 0.5,
        0, 0, 0, 0,
        0, -1.5, -0.5, 0.25,
        // piece 3: smooth continuation
        0, 2, 0, 0,
        0, 0, 0, 0,
        0, -1.5, 0, 0,
      ),
    };

    const leans = leanMass(makeCourse(inner), makeWorld(1e-12), () => []);
    assert.equal(leans.length, 1);
    const lean = leans[0];
    assert.ok(lean !== null && lean !== undefined);

    for (const second of [0, 0.25, 0.5, 0.5 + 5e-7, 0.5 + 1e-6, 0.75, 1.0]) {
      const point = lean.read(second, "right");
      assert.ok(
        Number.isFinite(point.place.x) &&
          Number.isFinite(point.place.z) &&
          Math.abs(point.place.x) < 1 &&
          Math.abs(point.place.z) < 1,
        `expected bounded CoM lean at ${second}s, got (${point.place.x}, ${point.place.z})`,
      );
    }
  });
});
