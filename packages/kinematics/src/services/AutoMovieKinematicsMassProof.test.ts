import { AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boundMassVariation } from "../internal/mass-movement/boundMassVariation";
import { listMassParts } from "../internal/mass-movement/listMassParts";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsContactReading } from "./AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsFrameVariation } from "./AutoMovieKinematicsFrameVariation";
import { AutoMovieKinematicsMassProof } from "./AutoMovieKinematicsMassProof";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

const { add, cross, scale, subtract } = AutoMovieGeometryVector3;

/** A curve of one component for each row of coefficients, over one or several pieces. */
function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[], end: number): IAutoMovieStagedCurve {
  return { kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, end), coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((order) => row[order] ?? 0))) };
}

/** Links one after the other on joints that turn or slide without a bound. */
function chain(links: readonly { readonly mass: IAutoMovieRigMass; readonly joint?: { readonly motion: "turn" | "slide"; readonly direction: IAutoMovieVector3; readonly at: IAutoMovieVector3 } }[], half: number, friction?: number): IAutoMovieRig {
  return {
    type: "rig", id: "chain", location: { file: "chain.ts", line: 1, column: 1 },
    materials: [{ id: "stuff", ...(friction === undefined ? {} : { friction }) }],
    links: links.map(({ mass }, index): IAutoMovieRigLink => ({ id: `link-${index}`, mass, solids: [] })),
    joints: links.flatMap(({ joint }, index): IAutoMovieRigJoint[] => (joint ? [{
      id: `joint-${index}`, parent: `link-${index - 1}`, child: `link-${index}`, frame: { position: joint.at, rotation: ORIGIN.rotation },
      motion: { type: "axes", axes: [{ id: "along", motion: joint.motion, direction: joint.direction, range: null, rest: 0 }] },
    }] : [])),
    sites: [{
      id: "under", on: { type: "link", id: "link-0", frame: { position: ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, material: "stuff",
      surface: { type: "patch", outline: [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }] },
    }],
  };
}

function plate(half: number, friction?: number): IAutoMovieRig {
  const under: IAutoMovieRig = chain([{ mass: point(1, ORIGIN.position) }], half, friction);
  return { ...under, id: "plate", sites: [{ ...under.sites![0]!, on: { type: "link", id: "link-0", frame: ORIGIN } }] };
}

function point(mass: number, centre: IAutoMovieVector3): IAutoMovieRigMass {
  return { mass, centre, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
}

/** A chain that stands on a plate with its first link at the origin, and moves by the curves of its joints. */
function stand(rig: IAutoMovieRig, angles: readonly (readonly number[])[], end: number, bearer: IAutoMovieRig = plate(100, 0.8), speed: number = 0): AutoMovieKinematicsMassProof.IProps {
  const face = (body: number, transform: IAutoMovieRigidTransform): { readonly type: "fixed"; readonly body: number; readonly link: number; readonly site: number; readonly transform: IAutoMovieRigidTransform } =>
    ({ type: "fixed", body, link: 0, site: 0, transform });
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: bearer }, { rig }], end,
    relations: [{ id: "bears", meet: "surfaces", a: face(0, ORIGIN), b: face(1, { position: ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } }) }],
  });
  const still = (body: number, coordinates: IAutoMovieResolvedPieces["coordinates"]): IAutoMovieResolvedPieces => ({
    body, interval: { start: 0, end }, holder: -1, coordinates, still: new Float64Array(coordinates.length),
    place: curve("place", [[0, speed], [0], [0]], end), attitude: curve("attitude", [[0], [0], [0], [1]], end),
  });
  return { staging, schedule, pieces: [still(0, []), still(1, angles.map((row) => curve("scalar", [row], end)))], bodies: Int32Array.of(1), phase: 0, applied: [], tolerance: 1e-3 };
}

/** The frames of all links of the bodies at one second, in the order of the bodies. A held one lies on the last link of the first. */
function frames({ staging, pieces, bodies }: AutoMovieKinematicsMassProof.IProps, second: number): readonly IAutoMovieRigidTransform[] {
  const read = ({ coefficients }: IAutoMovieStagedCurve): readonly number[] => Array.from({ length: coefficients.length / 4 }, (_, index) =>
    [3, 2, 1, 0].reduce((sum, order) => sum * second + coefficients[4 * index + order]!, 0));
  const placed: IAutoMovieRigidTransform[] = [];
  for (const body of bodies) {
    const own: IAutoMovieResolvedPieces = pieces.find((one) => one.body === body)!;
    const [x, y, z] = read(own.place!);
    const turn: readonly number[] = read(own.attitude!);
    const [a, b, c, w] = turn.map((part) => part / Math.hypot(...turn));
    const local: IAutoMovieRigidTransform = { position: { x: x!, y: y!, z: z! }, rotation: { x: a!, y: b!, z: c!, w: w! } };
    const swept: Float64Array = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[body]!.rig, want: {},
      pose: {
        body, root: own.holder < 0 ? local : AutoMovieGeometryRigidTransform.prepareCompose(placed.at(-1)!)(local),
        velocity: null, rates: null, values: Float64Array.from(own.coordinates, (one) => read(one!)[0]!),
      },
    })).frames;
    for (let at: number = 0; at < swept.length; at += 7)
      placed.push({
        position: { x: swept[at]!, y: swept[at + 1]!, z: swept[at + 2]! },
        rotation: { x: swept[at + 3]!, y: swept[at + 4]!, z: swept[at + 5]!, w: swept[at + 6]! },
      });
  }
  return placed;
}

/** The true reserve at one second, by Newton and Euler from second differences of places alone. */
function truth(props: AutoMovieKinematicsMassProof.IProps, second: number): number {
  const near: number = 1e-4 * props.schedule.phases[0]!.interval.end;
  const read: readonly (readonly IAutoMovieRigidTransform[])[] = [-near, 0, near].map((shift) => frames(props, second + shift));
  const masses: readonly IAutoMovieRigMass[] = Array.from(props.bodies).flatMap((body) => {
    const { rig } = props.staging.bodies[body]!;
    return rig.links.map(({ id }) => rig.rig.links.find((one) => one.id === id)!.mass!);
  });
  let [mass, whole, force, moment] = [0, ORIGIN.position, ORIGIN.position, ORIGIN.position];
  for (const [index, { mass: own, centre, moments, products }] of masses.entries()) {
    const change = (track: (frame: IAutoMovieRigidTransform) => IAutoMovieVector3): readonly [IAutoMovieVector3, IAutoMovieVector3] => {
      const [before, now, behind] = read.map((list) => track(list[index]!));
      return [now!, scale(add(subtract(behind!, now!), subtract(before!, now!)), 1 / (near * near))];
    };
    const [place, push] = change((frame) => AutoMovieGeometryRigidTransform.preparePoint(frame)(centre));
    mass += own;
    [whole, force, moment] = [add(whole, scale(place, own)), add(force, scale(push, own)), add(moment, scale(cross(place, push), own))];
    // The sum of the mass times the product of two of its coordinates.
    const half: number = (moments.x + moments.y + moments.z) / 2;
    const spread: readonly (readonly number[])[] = [
      [half - moments.x, -products.z, -products.y], [-products.z, half - moments.y, -products.x], [-products.y, -products.x, half - moments.z],
    ];
    const axes = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((axis) => change((frame) => AutoMovieGeometryRigidTransform.prepareDirection(frame)(axis)));
    for (const [i, [axis]] of axes.entries())
      for (const [j, [, turned]] of axes.entries()) moment = add(moment, scale(cross(axis, turned), spread[i]![j]!));
  }
  const centre: IAutoMovieVector3 = scale(whole, 1 / mass);
  return acceptStaged(AutoMovieKinematicsMassSupport.measure({
    mass, gravity: props.staging.staging.gravity, centre, acceleration: scale(force, 1 / mass), turning: subtract(moment, cross(centre, force)),
    force: ORIGIN.position, moment: ORIGIN.position, tolerance: 1e-6, loads: false,
    contacts: acceptStaged(AutoMovieKinematicsContactReading.read(props)).map(({ at }) => at),
  })).reserve;
}

/** Numbers from 0 to 1 that are the same on every run. */
function prepareDraw(seed: number): () => number {
  let state: number = seed;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/**
 * A drawn chain of 1 to 5 joints, each of which turns or slides along a drawn cubic.
 *
 * In every second one the root sways and shifts too. In every third one the last link
 * holds another body, whose root moves in it.
 */
function draw(seed: number, size: number): AutoMovieKinematicsMassProof.IProps {
  const next: () => number = prepareDraw(seed);
  for (let skip: number = 0; skip < 5; ++skip) next();
  const vector = (length: number): IAutoMovieVector3 => ({ x: length * (next() - 0.5), y: length * (next() - 0.5), z: length * (next() - 0.5) });
  const inertia = (mass: number, centre: IAutoMovieVector3): IAutoMovieRigMass => {
    // Of a box with drawn edges about axes that are turned about Y, so that no axis is principal by itself.
    const [a, b, c] = [next(), next(), next()].map((edge) => (mass * (0.4 * size * edge) ** 2) / 12);
    const [cos, sin] = [Math.cos(6 * next()), Math.sin(6 * next())];
    const length: number = Math.hypot(cos, sin);
    const [co, si] = [cos / length, sin / length];
    const [x, z] = [b! + c!, a! + b!];
    return { mass, centre, moments: { x: co * co * x + si * si * z, y: a! + c!, z: si * si * x + co * co * z }, products: { x: 0, y: co * si * (z - x), z: 0 } };
  };
  const joints: number = 1 + Math.floor(5 * next());
  const slides: readonly boolean[] = Array.from({ length: joints }, () => next() < 0.25);
  const end: number = 2 * Math.sqrt(size);
  const links = [{ mass: inertia(10, { x: 0, y: 0.3 * size, z: 0 }) }, ...slides.map((slide) => ({
    mass: inertia(0.5 + 4 * next(), vector(0.4 * size)),
    joint: { motion: slide ? "slide" as const : "turn" as const, direction: AutoMovieGeometryVector3.normalize(vector(1)), at: { ...vector(0.5 * size), y: 0.3 * size } },
  }))];
  const cubic = (most: number, value?: number): readonly number[] => [0, 1, 2, 3].map((order) => (order === 0 && value !== undefined ? value : ((next() - 0.5) * most) / end ** order));
  const stood: AutoMovieKinematicsMassProof.IProps = stand(chain(links, 0.35 * size, 0.8), slides.map((slide) => cubic(slide ? 0.4 * size : 120)), end);
  const sway = (one: IAutoMovieResolvedPieces, most: number, start?: number): IAutoMovieResolvedPieces => ({
    ...one,
    place: curve("place", [0, 1, 2].map(() => cubic(most * size, start)), end),
    attitude: curve("attitude", [0, 0, 0, 1].map((value) => cubic(most, value)), end),
  });
  const [bearer, chained] = stood.pieces;
  // The root begins where the relation has it, since that is where the contact is read.
  const own: IAutoMovieResolvedPieces = seed % 2 ? chained! : sway(chained!, 0.05, 0);
  if (seed % 3) return { ...stood, pieces: [bearer!, own], tolerance: 1e-3 * size };

  const load: IAutoMovieRig = { ...chain([{ mass: inertia(1 + next(), vector(0.2 * size)) }], size, 0.8), id: "load" };
  const at = (body: number, link: number): IAutoMovieResolvedStatement["frames"][number] => ({ type: "fixed", body, link, site: -1, transform: ORIGIN });
  const [first] = stood.staging.statements;
  const held: IAutoMovieResolvedStatement = { ...first!, frames: [at(1, joints), at(2, 0)] };
  const { staging } = relateBodies({ bodies: [{ rig: load }], relations: [], end });
  const carried: IAutoMovieResolvedPieces = { ...sway(chained!, 0.2), body: 2, holder: 1, coordinates: [], still: new Float64Array() };
  return {
    ...stood, tolerance: 1e-3 * size, bodies: Int32Array.of(1, 2), pieces: [bearer!, own, carried],
    staging: { ...stood.staging, statements: [first!, held], bodies: [...stood.staging.bodies, staging.bodies[0]!] },
    schedule: { ...stood.schedule, phases: [{ ...stood.schedule.phases[0]!, relations: Int32Array.of(0, 1) }] },
  };
}

describe("Support over an interval", (): void => {
  const rest = (keep: boolean): AutoMovieKinematicsMassProof.IProps => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant" || (keep && statement.type === "relation")),
    }));
    const still = (values: readonly number[], kind: "place" | "attitude"): IAutoMovieStagedCurve => ({
      kind, width: values.length as 3 | 4, times: Float64Array.of(0, 6), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => ({
      body: index, interval: { start: 0, end: 6 }, holder: -1, place: still([0, 0, 0], "place"), attitude: still([0, 0, 0, 1], "attitude"),
      still: Float64Array.from(body.rig.coordinates, (one) => (one.of === "boom" ? -20 : one.of === "stick" ? 70 : one.of === "bucket" ? 30 : one.rest)),
      coordinates: body.rig.coordinates.map(() => null),
    }));
    return { staging, schedule: cutStaged(staging, 6), pieces, bodies: Int32Array.of(1), phase: 0, applied: [], tolerance: 1e-3 };
  };

  test("a machine at rest keeps one reserve for the whole phase", (): void => {
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove(rest(true)));
    assert.ok(reserves.length > 0);
    for (const one of reserves) {
      assert.equal(one.by, "proof");
      // Half the width over both tracks is 1.25 metres, and the machine is even from side to side.
      assert.ok(one.reserve > 0 && one.reserve <= 1.25 + 1e-6);
    }
  });

  test("a machine that turns its loaded house over standing tracks needs no movement of its mass", (): void => {
    const calm: AutoMovieKinematicsMassProof.IProps = rest(true);
    const { end } = calm.schedule.phases[0]!.interval;
    // The bucket is full, with 1000 kilograms more, and the house turns by a quarter from rest to rest.
    const props: AutoMovieKinematicsMassProof.IProps = {
      ...calm,
      staging: { ...calm.staging, bodies: calm.staging.bodies.map((body, index) => (index !== 1 ? body : { ...body, rig: { ...body.rig, rig: {
        ...body.rig.rig, links: body.rig.rig.links.map((link) => (link.id === "bucket" && link.mass ? { ...link, mass: { ...link.mass, mass: link.mass.mass + 1000 } } : link)),
      } } })) },
      pieces: calm.pieces.map((one) => ({
        ...one, coordinates: Array.from(calm.staging.bodies[one.body]!.rig.coordinates, (coordinate, index) =>
          curve("scalar", [coordinate.of === "slew" ? [0, 0, 270 / end ** 2, -180 / (end * end * end)] : [one.still[index]!]], 6)),
      })),
    };
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove(props));
    for (const { interval, reserve, by } of reserves) {
      assert.equal(by, "proof");
      assert.ok(reserve > 0);
      for (const part of [0.1, 0.5, 0.9]) assert.ok(reserve <= truth(props, interval.start + part * (interval.end - interval.start)) + 1e-4);
    }
    // By the lever the common centre lies 0.80 metres before the middle, and half the width over both tracks is 1.25.
    assert.ok(Math.min(...reserves.map(({ reserve }) => reserve)) < 0.46);
  });

  test("a phase without a contact has no reserve", (): void => {
    refuseStaged(AutoMovieKinematicsMassProof.prove(rest(false)));
  });

  test("the bound of a drawn chain is never above the truth and near to it somewhere", (): void => {
    for (let seed: number = 1; seed <= 40; ++seed) {
      const size: number = [0.1, 1, 10, 1][seed % 4]!;
      const props: AutoMovieKinematicsMassProof.IProps = draw(seed, size);
      const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove(props));
      const { interval: { end } } = props.schedule.phases[0]!;
      assert.equal(reserves[0]!.interval.start, 0);
      assert.equal(reserves.at(-1)!.interval.end, end);
      for (const [index, { interval, reserve, by }] of reserves.entries()) {
        assert.equal(by, "proof");
        if (index) assert.equal(interval.start, reserves[index - 1]!.interval.end);
        let least: number = Infinity;
        const steps: number = Math.max(2, Math.ceil(60 / reserves.length));
        for (let step: number = 0; step <= steps; ++step) {
          const second: number = interval.start + (step / steps) * (interval.end - interval.start);
          if (second > 0.001 * end && second < 0.999 * end) least = Math.min(least, truth(props, second));
        }
        assert.ok(reserve <= least + 1e-5 * size, `seed ${seed}: ${reserve} above ${least}`);
      }
    }
  });

  test.each([0.01, 1, 100])("a mass on a circle presses farther out by its height over the fall, at size %s", (size): void => {
    const [radius, height, rate] = [0.1 * size, size, 1.5 / Math.sqrt(size)];
    const end: number = (2 * Math.PI) / rate;
    const links = [{ mass: point(1e-9, ORIGIN.position) }, {
      mass: point(5, { x: radius, y: 0, z: 0 }), joint: { motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: { x: 0, y: height, z: 0 } },
    }];
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove({ ...stand(chain(links, 0.4 * size, 0.8), [[0, (rate * 180) / Math.PI]], end), tolerance: 1e-3 * size }));
    const least: number = Math.min(...reserves.map(({ reserve }) => reserve));
    const expected: number = 0.4 * size - radius * (1 + (height * rate * rate) / 9.81);
    assert.ok(least <= expected + 1e-6 * size && least >= expected - 1.5e-3 * size);
  });

  test("one long stretch is enough to say that a quiet movement holds, and a wild one is named with what is missing", (): void => {
    const links = [{ mass: point(60, { x: 0, y: 0.5, z: 0 }) }, {
      mass: point(6, { x: 0, y: -0.4, z: 0 }), joint: { motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, at: { x: 0, y: 1, z: 0 } },
    }];
    const quiet = acceptStaged(AutoMovieKinematicsMassProof.prove({ ...stand(chain(links, 0.12, 0.8), [[0, 12, -4]], 3), enough: 0 }));
    assert.equal(quiet.length, 1);
    assert.ok(quiet[0]!.by === "proof" && quiet[0]!.reserve > 0);
    const wild: AutoMovieKinematicsMassProof.IProps = { ...stand(chain(links, 0.12, 0.8), [[0, 500, -170]], 3), enough: 0 };
    const [fault] = acceptStaged(AutoMovieKinematicsMassProof.prove(wild)).filter(({ reserve }) => reserve < 0);
    assert.equal(fault!.by, "proof");
    const { start, end } = fault!.interval;
    const worst: number = Math.min(...Array.from({ length: 21 }, (_, step) => truth(wild, Math.min(2.999, Math.max(0.001, start + (step / 20) * (end - start))))));
    assert.ok(worst <= fault!.reserve + 1e-3);
  });

  test.each([0.01, 1, 100])("a border cuts the phase where the reserve passes it, at size %s", (size): void => {
    const links = [{ mass: point(20, { x: 0, y: 0.5 * size, z: 0 }) }];
    const end: number = 2 * Math.sqrt(size);
    const weight: number = 20 * 9.81;
    // A push at a height of 1 goes from 0 up to 0.6 of the weight and back along a parabola.
    const applied = [{
      statement: 0, moment: null, at: curve("place", [[0], [size], [0]], end),
      force: curve("place", [[0, (2.4 * weight) / end, (-2.4 * weight) / end ** 2], [0], [0]], end),
    }];
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove({ ...stand(chain(links, 0.3 * size, 0.8), [], end), applied, tolerance: 1e-3 * size, border: 0 }));
    const missed = reserves.filter(({ reserve }) => reserve < 0);
    // The reserve is 0.3 less the share of the push, so it is 0 where the share is a half of its greatest.
    const passes: number = (end / 2) * (1 - Math.SQRT1_2);
    const shortest: number = end / 4096;
    assert.ok(missed[0]!.interval.start <= passes + 1e-9 * end && missed[0]!.interval.start >= passes - shortest);
    assert.ok(missed.at(-1)!.interval.end >= end - passes - 1e-9 * end && missed.at(-1)!.interval.end <= end - passes + shortest);
    for (const [index, { interval }] of missed.slice(1).entries()) assert.equal(interval.start, missed[index]!.interval.end);
    const least = missed.reduce((a, b) => (b.reserve < a.reserve ? b : a));
    assert.ok(least.reserve <= -0.3 * size + 1e-9 * size && least.reserve >= -0.301 * size - 1e-9 * size);
    assert.ok(Math.abs(least.worst - end / 2) <= 0.1 * end);
  });

  test("a phase that is cut at stated seconds has a reserve between each two of them", (): void => {
    const end: number = 2;
    const weight: number = 20 * 9.81;
    const applied = [{
      statement: 0, moment: null, at: curve("place", [[0], [1], [0]], end),
      force: curve("place", [[0, (2.4 * weight) / end, (-2.4 * weight) / end ** 2], [0], [0]], end),
    }];
    const cuts: readonly number[] = [0.25, 0.5, 0.75, 1.25];
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove({
      ...stand(chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.8), [], end), applied, tolerance: 0.01, cuts,
    }));
    for (const { interval } of reserves) assert.ok(cuts.every((second) => second <= interval.start || second >= interval.end));
    for (const [index, second] of [0, ...cuts].entries()) {
      const next: number = cuts[index] ?? end;
      const own = reserves.filter(({ interval }) => interval.start >= second && interval.end <= next);
      // The share of the push is greatest where the part lies nearest to the middle.
      const at: number = Math.min(Math.max(1, second), next);
      assert.ok(Math.abs(Math.min(...own.map(({ reserve }) => reserve)) - (0.3 - 0.6 * at * (2 - at))) <= 0.01 + 1e-9);
    }
  });

  test("a part that is asked alone is cut no finer than the whole phase", (): void => {
    const end: number = 2;
    const weight: number = 20 * 9.81;
    const applied = [{
      statement: 0, moment: null, at: curve("place", [[0], [1], [0]], end),
      force: curve("place", [[0, (2.4 * weight) / end, (-2.4 * weight) / end ** 2], [0], [0]], end),
    }];
    const passes: number = (end / 2) * (1 - Math.SQRT1_2);
    const within = { start: passes - 0.003, end: passes + 0.002 };
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove({
      ...stand(chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.8), [], end), applied, border: 0, within,
    }));
    assert.deepEqual([reserves[0]!.interval.start, reserves.at(-1)!.interval.end], [within.start, within.end]);
    const missed = reserves.filter(({ reserve }) => reserve < 0);
    assert.ok(missed[0]!.interval.start <= passes + 1e-9 && missed[0]!.interval.start >= passes - end / 4096);
    for (const { interval } of reserves) assert.ok(interval.end - interval.start > end / 8192);
  });

  test("one walk along the links gives each part the bounds of its own frame", (): void => {
    for (let seed: number = 1; seed <= 12; ++seed) {
      const { staging, pieces, bodies, schedule } = draw(seed, 1);
      const { end } = schedule.phases[0]!.interval;
      const interval = { start: 0.25 * end, end: 0.5 * end };
      const parts = acceptStaged(listMassParts(staging, bodies));
      const alone = parts.map(({ body, link, at }) => acceptStaged(AutoMovieKinematicsFrameVariation.bound({
        staging, pieces, interval, in: null, frame: { type: "fixed", body, link, site: -1, transform: at },
      })));
      assert.deepEqual(acceptStaged(boundMassVariation(staging, pieces, parts, interval)), alone);
    }
  });

  test("a force from outside moves the place that is pressed by its moment over the weight", (): void => {
    const links = [{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }];
    const place = (row: readonly number[]): IAutoMovieStagedCurve => curve("place", [row, [0.8], [0]], 2);
    const applied = [{ statement: 0, force: place([5, 10]), moment: null, at: place([0.1]) }].map((one) => ({ ...one, force: curve("place", [[5, 10], [0], [0]], 2) }));
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove({ ...stand(chain(links, 0.3, 0.8), [], 2), applied }));
    // 25 newtons push at a height of 0.8 metres at the end.
    assert.ok(Math.abs(Math.min(...reserves.map(({ reserve }) => reserve)) - (0.3 - (25 * 0.8) / (20 * 9.81))) < 1.1e-3);
  });

  test("a wheel that is sped up is held by friction alone", (): void => {
    const links = [{ mass: point(10, ORIGIN.position) }, {
      mass: { mass: 5, centre: ORIGIN.position, moments: { x: 0.1, y: 0.2, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
      joint: { motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0.5, z: 0 } },
    }];
    const spin = (friction: number, moment: number): number => {
      const half: number = (moment / 0.2 / 2) * (180 / Math.PI);
      return Math.min(...acceptStaged(AutoMovieKinematicsMassProof.prove({
        ...stand(chain(links, 0.2, friction), [[0, 0, half]], 1, plate(100, friction)), enough: 0,
      })).map(({ reserve }) => reserve));
    };
    // 147 newtons on corners at 0.283 metres hold up to 41.6 newton metres times the friction.
    const left: number = spin(0.5, 10);
    assert.ok(left > 0 && left < 0.2, `${left} m`);
    assert.equal(spin(0.5, 25), -Infinity);
  });

  test("a sled stands on its friction in motion alone, and its reserve goes ahead with the slowing", (): void => {
    const glide = (slowing: number): number => {
      const still: AutoMovieKinematicsMassProof.IProps = stand(chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.2), [], 1, plate(100, 0.2));
      const place: IAutoMovieStagedCurve = curve("place", [[0, 2, -slowing / 2], [0], [0]], 1);
      return Math.min(...acceptStaged(AutoMovieKinematicsMassProof.prove({ ...still, pieces: still.pieces.map((one) => (one.body === 1 ? { ...one, place } : one)) })).map(({ reserve }) => reserve));
    };
    // The load presses ahead of the centre by its height times the friction.
    assert.ok(Math.abs(glide(0.2 * 9.81) - 0.2) < 8e-3);
    // Nothing slides on at the same speed, and no friction of 0.2 stops it sooner.
    assert.ok(glide(0) < 0 && glide(0.3 * 9.81) < 0);
  });

  test("a phase of a few microseconds is settled by its ends, where rounding is all that is left out", (): void => {
    const links = [{ mass: point(10, { x: 0, y: 0.5, z: 0 }) }, {
      mass: point(1, { x: 0.3, y: 0, z: 0 }), joint: { motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0.8, z: 0 } },
    }];
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove(stand(chain(links, 0.3, 0.8), [[0, 20]], 4e-6)));
    assert.ok(reserves.length <= 2, `${reserves.length} parts`);
  });

  test("contacts that lean against each other are proved as well", (): void => {
    const links = [{ mass: point(10, { x: 0, y: 0.6, z: 0 }) }, {
      mass: point(1, { x: 0, y: -0.2, z: 0 }), joint: { motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, at: { x: 0, y: 0.8, z: 0 } },
    }];
    const props: AutoMovieKinematicsMassProof.IProps = stand(chain(links, 0.1, 0.6), [[0, 20, -5]], 2);
    const [one] = props.staging.statements;
    const lean = (side: number): IAutoMovieResolvedStatement => {
      const half: number = (side * Math.PI) / 16;
      const transform: IAutoMovieRigidTransform = { position: { x: side * 0.4, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) } };
      const under: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(transform)({ position: ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } });
      return { ...one!, frames: [{ type: "fixed", body: 0, link: 0, site: 0, transform }, { type: "fixed", body: 1, link: 0, site: 0, transform: under }] };
    };
    const asked: AutoMovieKinematicsMassProof.IProps = {
      ...props, enough: 0, staging: { ...props.staging, statements: [lean(-1), lean(1)] },
      schedule: { ...props.schedule, phases: [{ ...props.schedule.phases[0]!, relations: Int32Array.of(0, 1) }] },
    };
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove(asked));
    for (const { interval, reserve, by } of reserves) {
      assert.equal(by, "proof");
      assert.ok(reserve >= 0);
      for (const part of [0.1, 0.5, 0.9]) assert.ok(reserve <= truth(asked, interval.start + part * (interval.end - interval.start)) + 2e-3);
    }
  });

  test("a bearer that shifts is proved as one at rest, and its push moves the place that is pressed", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0.05, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const steady: AutoMovieKinematicsMassProof.IProps = stand(rig, [], 2, plate(100, 0.8), 0.4);
    for (const { reserve, by } of acceptStaged(AutoMovieKinematicsMassProof.prove(steady))) {
      assert.equal(by, "proof");
      assert.ok(Math.abs(reserve - 0.25) < 1e-9);
    }
    // Both speed up along X by 0.6 metres per second squared.
    const place: IAutoMovieStagedCurve = curve("place", [[0, 0.4, 0.3], [0], [0]], 2);
    const faster = acceptStaged(AutoMovieKinematicsMassProof.prove({ ...steady, pieces: steady.pieces.map((one) => ({ ...one, place })) }));
    const expected: number = 0.3 - Math.abs(0.05 - (0.5 * 0.6) / 9.81);
    for (const { reserve, by } of faster) {
      assert.equal(by, "proof");
      assert.ok(reserve <= expected + 1e-9 && reserve >= expected - 1.1e-3);
    }
  });

  test("a bearer that turns is read at seconds and says so", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0.05, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const still: AutoMovieKinematicsMassProof.IProps = stand(rig, [], 2);
    const attitude: IAutoMovieStagedCurve = curve("attitude", [[0], [0, 0.1], [0], [1]], 2);
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove({ ...still, pieces: still.pieces.map((one) => ({ ...one, attitude })) }));
    for (const { reserve, by } of reserves) {
      assert.equal(by, "samples");
      // 0.2 radians a second press a tenth of a millimetre farther out, and the corners are followed within 5.
      assert.ok(Math.abs(reserve - 0.25) < 8e-3, `${reserve}`);
    }
  });

  test("an unknown mass or friction is missing and never a yes", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const light: IAutoMovieRig = { ...rig, links: [{ ...rig.links[0]!, mass: null }] };
    // Where one side alone states a friction it counts, so neither does here.
    for (const asked of [stand(light, [], 2), stand(chain([{ mass: point(20, ORIGIN.position) }], 0.3), [], 2, plate(100))])
      assert.deepEqual(refuseStaged(AutoMovieKinematicsMassProof.prove(asked)).map(({ kind }) => kind), ["missing"]);
  });
});
