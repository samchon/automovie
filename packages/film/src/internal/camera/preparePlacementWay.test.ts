import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide, IAutoMovieFilmView, IAutoMovieQuaternion, IAutoMovieResolvedCamera, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IStagedFeature } from "../staged/IStagedFeature";
import type { ICameraSample } from "./ICameraSample";
import type { IFeatureTravel } from "./IFeatureTravel";
import { frameInputs } from "./frameInputs";
import { placeCamera } from "./placeCamera";
import { preparePlacement } from "./preparePlacement";
import { preparePlacementWay } from "./preparePlacementWay";

type IShot = Parameters<typeof frameInputs>[0];

/** A body of one link that keeps its velocity and its turning. */
interface IDrift {
  readonly start: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly axis: IAutoMovieVector3;
  /** Radians per second. */
  readonly turn: number;
}

const GATE: IAutoMovieFilmView.IProjection = { left: -0.05, right: 0.05, top: 0.03, bottom: -0.03, near: 0.05, far: 1000 };
const ORIGIN: number = 10;
const SITES: readonly IAutoMovieVector3[] = [{ x: 0.1, y: 0.8, z: 0 }, { x: -0.2, y: -0.9, z: 0.1 }, { x: 0.4, y: 0, z: -0.3 }];
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** The same numbers for the same counter. */
function numbers(seed: number): (least: number, most: number) => number {
  let state: number = seed;
  return (least, most): number => {
    state = (state * 48271) % 2147483647;
    return least + (most - least) * state / 2147483647;
  };
}

function shotOf(placement: unknown): IShot {
  return {
    placement, focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0.1 },
    subjects: ["one", "two"].map((id) => ({ id, performer: id, hard: null, dead: null,
      frames: SITES.map((_, i) => ({ type: "site", path: [String(i)] })) })),
  } as unknown as IShot;
}

/** Bind a placement over two drifting bodies, and measure its camera beside the bound. */
function prepare(placement: unknown, bodies: readonly IDrift[]): {
  readonly times: readonly number[];
  readonly way: (from: number, to: number) => number;
  readonly travelled: (from: number, to: number) => number | null;
} {
  const shot: IShot = shotOf(placement);
  const inputs: ReturnType<typeof frameInputs> = frameInputs(shot, ORIGIN);
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(shot.placement, inputs, GATE, ORIGIN, [ORIGIN, ORIGIN + 10]);
  const course: ReturnType<typeof preparePlacementWay> = preparePlacementWay(shot.placement, inputs, GATE, ORIGIN, new Map());
  assert.ok(plan.success && course);
  const features: Map<object, IStagedFeature> = new Map([...inputs.points].map(([key, { frame }]) => [key, {
    body: ["one", "two"].indexOf(frame.performer), link: 0,
    local: { position: SITES[Number(frame.path[0])]!, rotation: AutoMovieGeometryQuaternion.identity() },
  }]));
  function sample(filmSecond: number, side: AutoMovieCompilerSide = "right"): ICameraSample {
    return { filmSecond, side, features, staged: { bodies: bodies.map(({ start, velocity, axis, turn }) => {
      const place: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(start, velocity, filmSecond - ORIGIN);
      const half: number = turn * (filmSecond - ORIGIN) / 2;
      const rotation: IAutoMovieQuaternion = { ...AutoMovieGeometryVector3.scale(axis, Math.sin(half)), w: Math.cos(half) };
      return { type: "present", velocities: null, values: new Float64Array(), rates: null, loose: [], looseSpeeds: null, cells: [],
        frames: Float64Array.of(place.x, place.y, place.z, rotation.x, rotation.y, rotation.z, rotation.w) };
    }) } };
  }
  return {
    times: course.times,
    way: (from, to): number => course.way(from, to, sample((from + to) / 2), (key): IFeatureTravel => {
      const { body, local } = features.get(key)!;
      const { velocity, turn } = bodies[body]!;
      return { part: String(body), turn: turn * (to - from),
        way: (AutoMovieGeometryVector3.length(velocity) + turn * AutoMovieGeometryVector3.length(local.position)) * (to - from) };
    }),
    travelled: (from, to): number | null => {
      let way: number = 0;
      let before: IAutoMovieResolvedCamera | null = plan.value(sample(from), new Map(), placeCamera);
      for (let i: number = 1; i <= 32; ++i) {
        const after: IAutoMovieResolvedCamera | null =
          plan.value(sample(from + (to - from) * i / 32, i === 32 ? "left" : "right"), new Map(), placeCamera);
        if (!before || !after) return null;
        way += AutoMovieGeometryVector3.distance(before.position, after.position);
        before = after;
      }
      return way;
    },
  };
}

const REST: IDrift = { start: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, axis: UP, turn: 0 };
const SINGLE = { type: "single", region: "one", bearing: { x: 0.3, y: 0.1, z: 1 }, point: { x: 0.4, y: 0.5 }, top: 0.2, bottom: 0.8 };
const PAIR = { type: "pair", regions: ["one", "two"], points: [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 }], theta: 1, phi: 0.3, up: UP };
const FIXED = { type: "fixed", frame: { position: { x: 1, y: 2, z: 9 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
const RAIL = { type: "path", outside: "hold", keys: [{ seconds: 1, distance: 0, easing: "easeInOut" }, { seconds: 3, distance: 4 }],
  path: { points: [{ x: 0, y: 2, z: 9 }, { x: 4, y: 2, z: 9 }], join: "straight" } };
const GROUP = { type: "group", regions: ["one", "two"], orientation: { x: 0, y: 0, z: 0, w: 1 } };

function aimed(origin: unknown, up: unknown): unknown {
  return { ...GROUP, orientation: { type: "aim", origin, target: { type: "site", performer: "two", path: ["1"] },
    track: { x: 0, y: 0, z: -1 }, up } };
}

// The way of the camera is measured by its own placement at 33 instants. Such a sum is
// never longer than the way itself.
test("no camera travels farther than its bound, whatever it follows", (): void => {
  const placements: readonly unknown[] = [
    SINGLE, PAIR, GROUP, aimed(FIXED, UP), aimed(FIXED, null), aimed(RAIL, UP), RAIL,
    { type: "move", start: 1, end: 3, from: SINGLE, to: PAIR, easing: { x1: 0.9, y1: 0.05, x2: 0.1, y2: 0.95 } },
    { type: "keys", keys: [{ seconds: 1, placement: GROUP, easing: "easeIn" }, { seconds: 2, placement: FIXED, easing: "step" }, { seconds: 3, placement: RAIL }] },
  ];
  for (const [index, placement] of placements.entries()) {
    const next: ReturnType<typeof numbers> = numbers(1000 + index);
    let bounded: number = 0;
    for (let i: number = 0; i < 200; ++i) {
      const bodies: IDrift[] = [-2, 2].map((x): IDrift => ({
        start: { x: x + next(-0.5, 0.5), y: next(-0.5, 0.5), z: next(-1, 1) },
        velocity: { x: next(-0.5, 0.5), y: next(-0.3, 0.3), z: next(-0.5, 0.5) },
        axis: AutoMovieGeometryVector3.normalize({ x: next(-1, 1), y: next(-1, 1), z: 1 }), turn: next(0, 0.5),
      }));
      const { times, way, travelled } = prepare(placement, bodies);
      const from: number = ORIGIN + next(0, 3.5);
      // A span ends at the next instant at which the camera may jump.
      const to: number = Math.min(from + next(0.002, 0.1), ...times.filter((time): boolean => time > from));
      const [bound, measured] = [way(from, to), travelled(from, to)];
      if (measured === null || bound === Infinity) continue;
      ++bounded;
      assert.ok(bound >= measured - 1e-9, `${index}, ${i}: ${measured} m, bound ${bound} m`);
    }
    assert.ok(bounded > 100, `${index}: ${bounded} bounded`);
  }
});

test("a camera that rides with one body travels exactly as far as it", (): void => {
  const { way, travelled } = prepare(SINGLE, [{ ...REST, velocity: { x: 0.6, y: 0, z: 0.8 } }, REST]);
  assert.ok(Math.abs(way(ORIGIN, ORIGIN + 0.5) - 0.5) < 1e-12);
  assert.ok(Math.abs(travelled(ORIGIN, ORIGIN + 0.5)! - 0.5) < 1e-12);
});

test("a rail and a resting camera are bounded without what they frame", (): void => {
  const rail: ReturnType<typeof prepare> = prepare(RAIL, [REST, REST]);
  assert.deepEqual(rail.times, [ORIGIN + 1, ORIGIN + 3]);
  // `easeInOut` passes half of the way in half of the time, and rests at both keys outside.
  assert.ok(Math.abs(rail.way(ORIGIN + 1, ORIGIN + 2) - 2) < 1e-12);
  assert.ok(Math.abs(rail.way(ORIGIN + 1, ORIGIN + 3) - 4) < 1e-12);
  assert.equal(rail.way(ORIGIN, ORIGIN + 1), 0);
  assert.equal(prepare(FIXED, [REST, REST]).way(ORIGIN, ORIGIN + 3), 0);
});

test("a span over a key has no bound, and one that ends at a step does not travel", (): void => {
  const placement = { type: "keys", keys: [
    { seconds: 1, placement: FIXED, easing: "step" }, { seconds: 2, placement: RAIL }, { seconds: 3, placement: FIXED },
  ] };
  const { way } = prepare(placement, [REST, REST]);
  assert.equal(way(ORIGIN + 1, ORIGIN + 2), 0);
  assert.equal(way(ORIGIN + 1.5, ORIGIN + 2.5), Infinity);
  const refused: IShot = shotOf({ type: "move", start: 2, end: 1, from: FIXED, to: FIXED });
  assert.equal(preparePlacementWay(refused.placement, frameInputs(refused, 0), GATE, 0, new Map()), null);
});
