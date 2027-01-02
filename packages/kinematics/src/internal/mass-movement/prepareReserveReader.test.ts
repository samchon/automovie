import { readEveryOrder } from "@automovie/config";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedLink,
  IAutoMovieRigChannel,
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

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFault } from "../least-work/IFault";
import type { IFaults } from "../least-work/IFaults";
import { searchFaults } from "../least-work/searchFaults";
import { sizeRow } from "../least-work/sizeRow";
import { weighRows } from "../least-work/weighRows";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import { EXCAVATOR_DIGS_STAGING } from "../test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { countSupportSolvers } from "../test/countSupportSolvers";
import { cutStaged } from "../test/cutStaged";
import { partedLoad } from "../test/partedLoad";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { relateBodies } from "../test/relateBodies";
import type { IReserveReader } from "./IReserveReader";
import { prepareReserveReader } from "./prepareReserveReader";

type IAsked = Omit<Parameters<typeof prepareReserveReader>[0], "contacts">;
type IRead = { readonly second: number; readonly reserve: number };

/** Prepare the reader over the contacts that bear the bodies. */
function prepare(props: IAsked): IReserveReader {
  return acceptStaged(prepareReserveReader({ ...props, contacts: acceptStaged(AutoMovieKinematicsContactReading.read(props)) }));
}

/** Read the reserve wherever a check reads it. */
function readAll(props: IAsked): readonly IRead[] {
  const { parts, read }: IReserveReader = prepare(props);
  return parts.flatMap((part) => (part.still ? [...new Set([part.start, part.end])] : seenSeconds(part, []))
    .map((second) => ({ second, reserve: acceptStaged(read(second, second < part.end ? "right" : "left")) })));
}

/** Search for misses by more than 0.1 mm, with or without the proofs, and note where the reserve is read. */
function search({ parts, read, within }: IReserveReader, proves: boolean, finest?: number) {
  const probes: number[] = [];
  const proofs: (readonly [number, number, boolean | null])[] = [];
  const bound: IReserveReader["within"] = proves && within ? (span) => {
    const result = within(span);
    proofs.push([span.start, span.end, result]);
    return result;
  } : undefined;
  const result: IFaults = searchFaults({
    parts, side: "right",
    ...(bound && { within: bound }),
    ...(finest !== undefined && { finest }),
    read: (second, side) => {
      probes.push(second);
      return weighRows(second, [sizeRow("", "m", acceptStaged(read(second, side, false)), [0, Infinity], 1e-4)]);
    },
  });
  return { probes, proofs, result };
}

function leastOf(props: IAsked): number {
  return Math.min(...readAll(props).map(({ reserve }) => reserve));
}

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

const { add, cross, scale, subtract } = AutoMovieGeometryVector3;

/** A curve of one component for each row of coefficients, over one or several pieces. */
function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[], end: number): IAutoMovieStagedCurve {
  return { kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, end), coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((order) => row[order] ?? 0))) };
}

/** Links one after the other on joints that turn or slide without a bound. */
function chain(links: readonly { readonly mass: IAutoMovieRigMass; readonly joint?: { readonly motion: "turn" | "slide"; readonly direction: IAutoMovieVector3; readonly at: IAutoMovieVector3 } }[], half: number, friction?: number): IAutoMovieRig {
  return {
    type: "rig", id: "chain",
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
function stand(rig: IAutoMovieRig, angles: readonly (readonly number[])[], end: number, bearer: IAutoMovieRig = plate(100, 0.8), speed: number = 0): IAsked {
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
function frames({ staging, pieces, bodies }: IAsked, second: number): readonly IAutoMovieRigidTransform[] {
  const read = ({ coefficients }: IAutoMovieStagedCurve): readonly number[] => Array.from({ length: coefficients.length / 4 }, (_, index) =>
    [3, 2, 1, 0].reduce((sum, order) => sum * second + coefficients[4 * index + order]!, 0));
  const placed: IAutoMovieRigidTransform[] = [];
  for (const body of bodies) {
    const own: IAutoMovieResolvedPieces = pieces.find((one) => one.body === body)!;
    const [x, y, z] = read(own.place!);
    const turn: readonly number[] = read(own.attitude!);
    const turnLen = Math.sqrt(turn.reduce((sum, part) => sum + part * part, 0));
    const [a, b, c, w] = turn.map((part) => part / turnLen);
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
function truth(props: IAsked, second: number): number {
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
    return state / 4294967296;
  };
}

/**
 * A drawn chain of 1 to 5 joints, each of which turns or slides along a drawn cubic.
 *
 * In every second one the root sways and shifts too. In every third one the last link
 * holds another body, whose root moves in it.
 */
function draw(seed: number, size: number): IAsked {
  const next: () => number = prepareDraw(seed);
  for (let skip: number = 0; skip < 5; ++skip) next();
  const vector = (length: number): IAutoMovieVector3 => ({ x: length * (next() - 0.5), y: length * (next() - 0.5), z: length * (next() - 0.5) });
  const inertia = (mass: number, centre: IAutoMovieVector3): IAutoMovieRigMass => {
    // Of a box with drawn edges about axes that are turned about Y, so that no axis is principal by itself.
    const [a, b, c] = [next(), next(), next()].map((edge) => {
      const scaled = 0.4 * size * edge;
      return (mass * scaled * scaled) / 12;
    });
    const [cos, sin] = [AutoMovieGeometryMath.cos(6 * next()), AutoMovieGeometryMath.sin(6 * next())];
    const length: number = AutoMovieGeometryMath.hypot(cos, sin);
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
  const cubic = (most: number, value?: number): readonly number[] => [0, 1, 2, 3].map((order) => (order === 0 && value !== undefined ? value : ((next() - 0.5) * most) / AutoMovieGeometryMath.pow(end, order)));
  const stood: IAsked = stand(chain(links, 0.35 * size, 0.8), slides.map((slide) => cubic(slide ? 0.4 * size : 120)), end);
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

/** A body with a swinging arm on two contacts that lean against each other. */
function leaning(): IAsked {
  const links = [{ mass: point(10, { x: 0, y: 0.6, z: 0 }) }, {
    mass: point(1, { x: 0, y: -0.2, z: 0 }), joint: { motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, at: { x: 0, y: 0.8, z: 0 } },
  }];
  const props: IAsked = stand(chain(links, 0.1, 0.6), [[0, 20, -5]], 2);
  const [one] = props.staging.statements;
  const lean = (side: number): IAutoMovieResolvedStatement => {
    const half: number = (side * Math.PI) / 16;
    const transform: IAutoMovieRigidTransform = { position: { x: side * 0.4, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) } };
    const under: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(transform)({ position: ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } });
    return { ...one!, frames: [{ type: "fixed", body: 0, link: 0, site: 0, transform }, { type: "fixed", body: 1, link: 0, site: 0, transform: under }] };
  };
  return {
    ...props, staging: { ...props.staging, statements: [lean(-1), lean(1)] },
    schedule: { ...props.schedule, phases: [{ ...props.schedule.phases[0]!, relations: Int32Array.of(0, 1) }] },
  };
}

describe("The support of a movement at single seconds", (): void => {
  test.each([8, 16])("%i supported translations take one reserve each and keep every failed probe", (count) => {
    const centre = { x: 0.015, y: 0.6, z: 0.02 };
    const base = stand(chain([{ mass: point(10, centre) }], 0.25, 0.6), [], 1);
    const { at } = acceptStaged(AutoMovieKinematicsContactReading.read(base))[0]!;
    const contacts = [{ at: { ...at, normal: { x: 0, y: 1, z: 0 } }, moves: null }];
    const make = (x: readonly number[], end = 1, turn = 0): IAsked => ({
      ...base, pieces: [base.pieces[0]!, {
        ...base.pieces[1]!, place: curve("place", [x, [0], [0, 0.01]], end),
        attitude: curve("attitude", [[0], [0, turn], [0], [1]], end),
      }],
    });
    let worked = 0;
    let ordinary = 0;
    for (let i = 0; i < count; ++i) {
      const ask = { ...make([0, 0.01, i % 2 ? 0.01 : -0.01]), contacts, moved: i % 3 === 0 };
      const full = search(acceptStaged(prepareReserveReader(ask)), false);
      const fast = search(acceptStaged(prepareReserveReader(ask)), true);
      assert.deepEqual(fast.result, full.result);
      assert.equal(fast.result.faults.length, 0);
      assert.deepEqual(full.proofs, []);
      assert.deepEqual(fast.proofs, [[0, 1, true]]);
      worked += fast.probes.length;
      ordinary += full.probes.length;
    }
    assert.equal(worked, count);
    assert.equal(ordinary, count * seenSeconds({ start: 0, end: 1 }, []).length);
    assert.ok(ordinary > worked);
    // A hump between equal endpoints, rising shear, a changing attitude, a short piece, a contact
    // limit and a growing twist keep every fault, and only what no bound decides is read.
    const asks = [
      { ...make([0, 1.4, -1.4]), moved: true, contacts },
      { ...make([0, 0, 0, 1.6]), contacts },
      { ...make([0, 0.02], 1, 0.2), contacts },
      { ...make([0, 0.01], 1e-5), contacts },
      { ...make([0, 0.01]), contacts: [{ ...contacts[0]!, at: { ...contacts[0]!.at, most: 90 } }] },
      { ...make([0, 0.01]), contacts, applied: [{
        force: curve("place", [[0], [0], [0]], 1),
        moment: curve("place", [[0], [0, 40], [0]], 1), statement: -1,
      }] },
    ];
    for (const [i, ask] of asks.entries()) {
      const full = search(acceptStaged(prepareReserveReader(ask)), false);
      const fast = search(acceptStaged(prepareReserveReader(ask)), true);
      assert.deepEqual(fast.result, full.result, String(i));
      assert.equal(full.result.faults.length > 0, i !== 2 && i !== 3, String(i));
      assert.ok(fast.probes.every((second) => full.probes.includes(second)), String(i));
      // The contact that is too weak from the begin leaves nothing to prove.
      if (i === 4) assert.equal(fast.probes.length, full.probes.length);
      else assert.ok(fast.probes.length < full.probes.length, `${i}: ${fast.probes.length} readings`);
    }
  });

  test("a miss between two readings that hold is found where its interval has no proof", (): void => {
    const [half, over, end]: readonly [number, number, number] = [0.25, 0.01, 1 / 30];
    const base: IAsked = stand(chain([{ mass: point(10, { x: 0, y: 0.6, z: 0 }) }], half, 0.6), [], end);
    // It crosses the middle at the begin, halfway and at the end. The greatest of u (u - 1/2) (u - 1) is 1 / (12 sqrt 3).
    const size: number = (half + over) * 12 * Math.sqrt(3);
    const way: readonly number[] = [0, size / (2 * end), (-1.5 * size) / (end * end), size / (end * end * end)];
    for (const sign of [1, -1]) {
      const [bearer, own] = base.pieces;
      const asked: IAsked = {
        ...base, moved: true, pieces: [bearer!, { ...own!, place: curve("place", [way.map((one) => sign * one), [0], [0]], end) }],
      };
      const plain = search(prepare(asked), false);
      assert.deepEqual([plain.probes.length, plain.result.faults], [3, []]);
      const { result, probes, proofs } = search(prepare(asked), true, 1e-3);
      assert.deepEqual(proofs[0], [0, end, false]);
      assert.ok(probes.length > plain.probes.length);
      // One lies on each side of the middle, which holds. Both end there, so they are told as one.
      assert.ok(result.parts);
      const misses: readonly IFault[] = result.parts[0]!.faults;
      assert.deepEqual([misses.length, result.faults.length], [2, 1]);
      for (const { remains } of misses) assert.ok(remains.value < 0 && remains.value >= -over - 1e-9, `${remains.value} m`);
      // The way that stays inside the sole by as much needs no more than the ordinary readings.
      const inside = asked.pieces.map((one) => one.body !== 1 ? one : {
        ...one, place: curve("place", [way.map((part) => (part * (half - 2 * over)) / (half + over)), [0], [0]], end),
      });
      assert.deepEqual(search(prepare({ ...asked, pieces: inside }), true, 1e-3).result.faults, []);
    }
  });

  test("no interval has a proof in which the differences of its places show a miss", (): void => {
    const steps: number = 24;
    let [proved, open]: [number, number] = [0, 0];
    for (let seed: number = 1; seed <= 24; ++seed) {
      const size: number = [0.1, 1, 10, 1][seed % 4]!;
      const props: IAsked = draw(seed, size);
      const { end } = props.schedule.phases[0]!.interval;
      const { within } = prepare(props);
      assert.ok(within);
      for (let step: number = 0; step < steps; ++step) {
        const interval = { start: (step / steps) * end, end: ((step + 1) / steps) * end };
        if (within(interval) !== true) {
          ++open;
          continue;
        }
        ++proved;
        for (const share of [0.1, 0.9]) {
          const second: number = interval.start + share * (interval.end - interval.start);
          const reserve: number = truth(props, second);
          // The measure itself is asked for within 1e-6 m.
          assert.ok(reserve >= -1e-4 * size,`seed ${seed} at ${second}: ${reserve}`);
        }
      }
    }
    assert.ok(proved > 0 && open > 0, `${proved} with a proof and ${open} without`);
  });

  test("contacts that one body carries are asked where they rest in it", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0.05, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const still: IAsked = stand(rig, [], 2);
    const carried = (place: readonly (readonly number[])[], attitude: readonly (readonly number[])[]): IReserveReader =>
      prepare({ ...still, pieces: still.pieces.map((one) => ({ ...one, place: curve("place", place, 2), attitude: curve("attitude", attitude, 2) })) });
    const upright: readonly (readonly number[])[] = [[0], [0], [0], [1]];
    const intervals = Array.from({ length: 16 }, (_, index) => ({ start: index / 8, end: (index + 1) / 8 }));
    // It turns about the upright, speeds up within the friction, and leans by 0.2 rad.
    for (const [place, attitude] of [
      [[[0], [0], [0]], [[0], [0, 0.1], [0], [1]]],
      [[[0, 0.4, 0.3], [0], [0]], upright],
      [[[0], [0], [0]], [[0], [0], [0, 0.05], [1]]],
    ] as const) {
      const { read, within } = carried(place, attitude);
      for (const interval of intervals) {
        assert.equal(within!(interval), true, JSON.stringify([place, attitude, interval]));
        assert.ok(acceptStaged(read(interval.start, "right")) >= 0);
      }
    }
    // 8.5 m/s² is more than the friction of 0.8 gives, and so is a floor that leans past its angle.
    for (const { read, within } of [
      carried([[0, 0, 4.25], [0], [0]], upright),
      carried([[0], [0], [0]], [[0], [0], [0.4], [1]]),
    ])
      for (const interval of intervals) {
        assert.equal(within!(interval), false);
        assert.ok(acceptStaged(read(interval.start, "right")) < 0);
      }
  });

  test("contacts that lean against each other have a proof while an arm swings between them", (): void => {
    const asked: IAsked = leaning();
    const { within } = prepare(asked);
    for (const start of [0.2, 0.6, 1, 1.4, 1.8]) {
      assert.equal(within!({ start, end: start + 0.01 }), true);
      assert.ok(truth(asked, start + 0.005) >= 0);
    }
  });

  test("a quiet movement is proved as a whole and a wild one misses as often as by readings alone", (): void => {
    const links = [{ mass: point(60, { x: 0, y: 0.5, z: 0 }) }, {
      mass: point(6, { x: 0, y: -0.4, z: 0 }), joint: { motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, at: { x: 0, y: 1, z: 0 } },
    }];
    const quiet: IAsked = stand(chain(links, 0.12, 0.8), [[0, 12, -4]], 3);
    assert.deepEqual(search(prepare(quiet), true).probes, [0]);
    assert.ok(search(prepare(quiet), false).probes.length > 80);
    const wild: IAsked = stand(chain(links, 0.12, 0.8), [[0, 500, -170]], 3);
    const full = search(prepare(wild), false);
    assert.ok(full.result.faults.length > 0);
    assert.deepEqual(search(prepare(wild), true).result, full.result);
  });

  test("a vessel, a stated share and a body without curves of its root have no proof", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const vessel: IAutoMovieRig = {
      ...rig,
      links: rig.links.map((link) => ({ ...link, contents: [{
        share: 0, channels: [{ id: "filling", factor: 1 }],
        rows: [{ share: 0, mass: point(0, ORIGIN.position) }, { share: 1, mass: point(1, { x: 0.1, y: 0.2, z: 0 }) }],
      }] })),
      channels: [{ id: "filling", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    };
    assert.equal(prepare(stand(vessel, [[0, 1]], 1)).within, undefined);
    const plain: IAsked = stand(rig, [], 1);
    const contacts = acceptStaged(AutoMovieKinematicsContactReading.read(plain));
    const load: IAutoMovieStagedCurve = curve("scalar", [[0.5, 0.1]], 1);
    assert.equal(acceptStaged(prepareReserveReader({
      ...plain, contacts: contacts.map((one) => ({ ...one, load, at: { ...one.at, share: 0.5 } })),
    })).within, undefined);
    const { within } = prepare(plain);
    assert.equal(within!({ start: 0, end: 1 }), true);
    // Beyond its curves the body has no place, whatever part of that time is asked.
    assert.equal(within!({ start: 0.5, end: 1.5 }), null);
  });

  test.each([8, 16])("a level carrier needs no solver for %i cold reserve readings", (count) => {
    const cold = countSupportSolvers(() => {
      for (let i = 0; i < count; ++i) {
        const one = point(10, { x: 0, y: 0.6, z: 0 });
        const asked = stand(chain([{ mass: one }], 0.1, 0.8), [], 1, plate(100, 0.8), i % 2);
        const reader = prepare(asked);
        for (const second of [0, 0.5, 1, 0.5])
          assert.ok(Math.abs(acceptStaged(reader.read(second, second === 1 ? "left" : "right")) - 0.1) < 1e-6);
      }
    });
    assert.equal(cold.solvers, 0);
    assert.equal(cold.programs, 0);
    // Two opposed slopes cannot use a common plane. Each normal contributes
    // 80% of its force vertically, so 10 kg needs 61.3125 N per slope.
    const base = stand(chain([{ mass: point(10, { x: 0, y: 0.6, z: 0 }) }], 0.1, 0.8), [], 1);
    const { at } = acceptStaged(AutoMovieKinematicsContactReading.read(base))[0]!;
    const contacts = [-1, 1].map((sign, relation) => ({
      moves: null,
      at: {
        ...at, relation, most: 80, friction: 0.2,
        normal: { x: -sign * 0.6, y: 0.8, z: 0 },
        corners: [-1, 1].flatMap((u) => [-1, 1].map((v) => ({
          x: sign * (0.35 + u * 0.08), y: u * 0.06, z: v * 0.1,
        }))),
      },
    }));
    const ready = countSupportSolvers(() => acceptStaged(prepareReserveReader({ ...base, contacts })));
    assert.equal(ready.solvers, 0);
    const initial = countSupportSolvers(() => acceptStaged(ready.value.read(0, "right", false)));
    assert.ok(initial.value < Infinity && initial.value >= 0);
    assert.equal(initial.solvers, 1);
    assert.ok(initial.programs > 0 && initial.checks > 0);
    const repeat = countSupportSolvers(() => acceptStaged(ready.value.read(0, "right", false)));
    assert.equal(repeat.value, initial.value);
    assert.equal(repeat.solvers, 0);
    assert.equal(repeat.checks, 0);
  });

  test("a detached subtree does not prevent reuse within one side of a cut", (): void => {
    const context: IMeasureContext = partedLoad();
    const { staging }: IMeasureContext = context;
    let visits: number = 0;
    const watched: readonly IAutoMovieResolvedBody[] = staging.bodies.map((body: IAutoMovieResolvedBody): IAutoMovieResolvedBody => ({
      ...body,
      rig: {
        ...body.rig,
        links: body.rig.links.map((link: IAutoMovieResolvedLink): IAutoMovieResolvedLink => ({
          ...link,
          get joint(): number {
            ++visits;
            return link.joint;
          },
        })),
      },
    }));
    const { read }: IReserveReader = prepare({
      ...context, staging: { ...staging, bodies: watched },
      bodies: Int32Array.of(1), phase: 0, applied: [], tolerance: 1e-4,
    });
    for (const [second, side] of [[0.5, "left"], [0.5, "right"], [1, "left"]] as const) {
      const first: number = acceptStaged(read(second, side));
      const before: number = visits;
      assert.equal(acceptStaged(read(second, side)), first);
      assert.equal(visits, before);
    }
  });

  test("a detached subtree leaves the reserve on the right side of the split", (): void => {
    const { read }: IReserveReader = prepare({
      ...partedLoad(), bodies: Int32Array.of(1), phase: 0, applied: [], tolerance: 1e-4,
    });
    for (const [second, side, expected] of [
      [1, "left", 0.5], [0.5, "left", 0.3], [0.5, "right", 0.5], [0, "right", 0.3],
    ] as const)
      assert.ok(Math.abs(acceptStaged(read(second, side)) - expected) <= 1e-10);
  });

  test("a miss counts by its moment where the contacts press with less than the weight", (): void => {
    const [mass, half, shift]: readonly [number, number, number] = [10, 0.2, 1e-3];
    /** A block whose mass lies `beside` its sole, which presses with a part of its weight and turns faster by `turn` rad/s² about Z. */
    const read = (beside: number, part: number, turn: number, allowed?: number): number => {
      const one: IAutoMovieRigMass = { ...point(mass, { x: half + beside, y: 0, z: 0 }), moments: { x: 1, y: 1, z: 1 } };
      const props: IAsked = stand(chain([{ mass: one }], half, 0.8), [], 1);
      const fall: number = props.staging.staging.gravity.y * (1 - part);
      const [bearer, own] = props.pieces;
      const moving: IAutoMovieResolvedPieces = {
        ...own!, place: curve("place", [[0], [0, 0, fall / 2], [0]], 1), attitude: curve("attitude", [[0], [0], [0, 0, turn / 4], [1]], 1),
      };
      return acceptStaged(prepare({ ...props, pieces: [bearer!, moving], ...(allowed !== undefined && { shift: allowed }) }).read(0, "right"));
    };
    const close = (value: number, expected: number): void => assert.ok(Math.abs(value - expected) < 1e-6, `${value} m for ${expected}`);
    // With all of its weight on them the contacts miss the same either way.
    for (const allowed of [undefined, shift]) close(read(0.01, 1, 0, allowed), -0.01);
    close(read(0.01, 0.05, 0), -0.01);
    close(read(0.01, 0.05, 0, shift), -0.0005);
    close(read(0.1, 0.05, 0, shift), -0.005);
    // Nothing presses, so no contact could give the least moment. 0.0981 N m is what the weight has over the shift.
    assert.equal(read(-half, 0, 0.09), -Infinity);
    assert.equal(read(-half, 0, 0.09, shift), 0);
    assert.equal(read(-half, 0, 0.11, shift), -Infinity);
  });

  test.each([
    ["a load that detaches", (): IAsked => ({ ...partedLoad(), bodies: Int32Array.of(1), phase: 0, applied: [], tolerance: 1e-4 })],
    ["a chain", (): IAsked => draw(1, 1)],
    ["a chain on a swaying root", (): IAsked => draw(2, 1)],
    ["a chain that holds another body", (): IAsked => draw(3, 1)],
    ["contacts that lean against each other", leaning],
  ] as const)("the order of the seconds changes no reserve of %s", (_, ask): void => {
    const props: IAsked = ask();
    const { start, end } = props.schedule.phases[0]!.interval;
    const middle: number = (start + end) / 2;
    const { kept, fresh } = readEveryOrder(
      () => {
        const { read }: IReserveReader = prepare(props);
        return ([second, side, exact]) => acceptStaged(read(second, side, exact));
      },
      [[start, "right"], [middle / 2, "right"], [middle, "left"], [middle, "right"], [end, "left"]].flatMap(([second, side]) =>
        [true, false].map((exact) => [second as number, side as "left" | "right", exact] as const)),
    );
    assert.deepEqual(kept, fresh);
  });

  const rest = (keep: boolean): IAsked => {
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

  test("a machine at rest is read at both ends of its rest and has one reserve", (): void => {
    const { parts } = prepare(rest(true));
    assert.ok(parts.every(({ still }) => still));
    const read: readonly IRead[] = readAll(rest(true));
    // Half the width over both tracks is 1.25 metres, and the machine is even from side to side.
    for (const { reserve } of read) assert.ok(reserve > 0 && reserve <= 1.25 + 1e-6 && Math.abs(reserve - read[0]!.reserve) < 1e-9);
  });

  test("a machine that turns its loaded house over standing tracks needs no movement of its mass", (): void => {
    const calm: IAsked = rest(true);
    const { end } = calm.schedule.phases[0]!.interval;
    // The bucket is full, with 1000 kilograms more, and the house turns by a quarter from rest to rest.
    const props: IAsked = {
      ...calm,
      staging: { ...calm.staging, bodies: calm.staging.bodies.map((body, index) => (index !== 1 ? body : { ...body, rig: { ...body.rig, rig: {
        ...body.rig.rig, links: body.rig.rig.links.map((link) => (link.id === "bucket" && link.mass ? { ...link, mass: { ...link.mass, mass: link.mass.mass + 1000 } } : link)),
      } } })) },
      pieces: calm.pieces.map((one) => ({
        ...one, coordinates: Array.from(calm.staging.bodies[one.body]!.rig.coordinates, (coordinate, index) =>
          curve("scalar", [coordinate.of === "slew" ? [0, 0, 270 / (end * end), -180 / (end * end * end)] : [one.still[index]!]], 6)),
      })),
    };
    const { read } = prepare(props);
    for (const share of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const reserve: number = acceptStaged(read(share * end, "right"));
      const expected = truth(props, share * end);
      assert.ok(reserve > 0 && Math.abs(reserve - expected) <= 1e-4, `${reserve} against ${expected}`);
    }
    // By the lever the common centre lies 0.80 metres before the middle, and half the width over both tracks is 1.25.
    assert.ok(leastOf(props) < 0.46);
  });

  test("a vessel that fills on one side stands as one that weighs so much at that second", (): void => {
    const empty: IAutoMovieRigMass = point(1, ORIGIN.position);
    const under: IAutoMovieRig = chain([{ mass: empty }], 1);
    const vessel: IAutoMovieRig = {
      ...under,
      links: under.links.map((link) => ({ ...link, contents: [{
        share: 0, channels: [{ id: "filling", factor: 1 }],
        rows: [{ share: 0, mass: point(0, ORIGIN.position) }, { share: 1, mass: point(1, { x: 0.5, y: 0.2, z: 0 }) }],
      }] })),
      channels: [{ id: "filling", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    };
    // It fills evenly within a second.
    const { read } = prepare(stand(vessel, [[0, 1]], 1));
    for (const share of [0, 0.25, 0.5, 0.75]) {
      const mass: number = 1 + share;
      const heavy: IAutoMovieRigMass = point(mass, { x: (0.5 * share) / mass, y: (0.2 * share) / mass, z: 0 });
      const wanted: number = acceptStaged(prepare(stand(chain([{ mass: heavy }], 1), [], 1)).read(share, "right"));
      const found: number = acceptStaged(read(share, "right"));
      assert.ok(Math.abs(found - wanted) < 1e-6, `${share}: ${found} instead of ${wanted}`);
    }
  });

  test.each([16, 32])("a driven centre skips the principal moments of %i moving links", (size) => {
    const empty = point(1, ORIGIN.position);
    const dry = chain(Array.from({ length: size }, (_, index) => ({
      mass: empty,
      joint: index === 0 ? undefined : {
        motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: ORIGIN.position,
      },
    })), 1, 0.8);
    const base = stand(dry, Array.from({ length: size - 1 }, () => [0, 1]), 1);
    const body = base.staging.bodies[1]!;
    let axes = 0;
    const links = body.rig.rig.links.map((link) => ({
      ...link,
      mass: {
        ...link.mass!,
        get moments() { ++axes; return link.mass!.moments; },
      },
    }));
    const watched = { ...body, rig: { ...body.rig, rig: { ...body.rig.rig, links } } };
    const props = { ...base, staging: { ...base.staging, bodies: [base.staging.bodies[0]!, watched] } };
    const contacts = acceptStaged(AutoMovieKinematicsContactReading.read(base));
    const expected = acceptStaged(prepareReserveReader({ ...base, contacts, moved: true }));
    const reader = acceptStaged(prepareReserveReader({ ...props, contacts, moved: true }));
    for (const second of [0, 0.5, 1]) {
      const side = second === 1 ? "left" : "right";
      assert.deepEqual(reader.read(second, side), expected.read(second, side));
    }
    assert.equal(axes, 0);
    const dynamic = acceptStaged(prepareReserveReader({ ...props, contacts }));
    assert.ok(axes >= size);
    assert.deepEqual(dynamic.read(0.5, "right"), prepare(base).read(0.5, "right"));
  });

  test.each([32, 64])("a filling vessel beside %i dry links reads only its own coordinates for mass", (size: number): void => {
    const empty: IAutoMovieRigMass = point(1, ORIGIN.position);
    const dry: IAutoMovieRig = chain(Array.from({ length: size }, (_: unknown, index: number): Parameters<typeof chain>[0][number] => ({
      mass: empty,
      joint: index === 0 ? undefined : {
        motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: ORIGIN.position,
      },
    })), 1, 0.8);
    const base: IAsked = stand(dry, Array.from({ length: size - 1 }, (): number[] => [0, 1]), 1);
    const jar: IAutoMovieRig = chain([{ mass: empty }], 1, 0.8);
    const liquid: IAutoMovieRigMass = point(1, { x: 0.5, y: 0, z: 0 });
    const vessel: IAsked = stand({
      ...jar, id: "vessel",
      links: jar.links.map((link: IAutoMovieRigLink): IAutoMovieRigLink => ({ ...link, contents: [{
        share: 0, channels: [{ id: "a", factor: 0.5 }, { id: "b", factor: 0.5 }],
        rows: [{ share: 0, mass: point(0, ORIGIN.position) }, { share: 1, mass: liquid }],
      }] })),
      channels: ["a", "b"].map((id: string): IAutoMovieRigChannel => ({ id, unit: "share", range: { least: 0, most: 1 }, rest: 0 })),
    }, [[0, 1], [0, 0.5]], 1);
    const body: IAutoMovieResolvedBody = base.staging.bodies[1]!;
    const dryPieces: IAutoMovieResolvedPieces = base.pieces[1]!;
    const wetPieces: IAutoMovieResolvedPieces = vessel.pieces[1]!;
    let names: number = 0;
    let dryReads: number = 0;
    let wetReads: number = 0;
    const watched: IAutoMovieResolvedBody = {
      ...body, rig: { ...body.rig, rig: {
        ...body.rig.rig,
        links: body.rig.rig.links.slice().reverse().map((link: IAutoMovieRigLink): IAutoMovieRigLink => ({
          ...link, get id(): string { ++names; return link.id; },
        })),
      } },
    };
    const props: IAsked = {
      ...base, bodies: Int32Array.of(1, 2),
      staging: { ...base.staging, bodies: [base.staging.bodies[0]!, watched, vessel.staging.bodies[1]!] },
      pieces: [
        base.pieces[0]!,
        { ...dryPieces, get still(): Float64Array { ++dryReads; return dryPieces.still; } },
        { ...wetPieces, body: 2, get still(): Float64Array { ++wetReads; return wetPieces.still; } },
      ],
    };
    const contacts: Parameters<typeof prepareReserveReader>[0]["contacts"] = acceptStaged(AutoMovieKinematicsContactReading.read(props));
    names = dryReads = wetReads = 0;
    const { read }: IReserveReader = acceptStaged(prepareReserveReader({ ...props, contacts }));
    const initial: Record<"names" | "dryReads" | "wetReads", number> = { names, dryReads, wetReads };
    for (const second of [1, 0.25, 0, 0.75, 0.25]) {
      const share: number = 0.75 * second;
      const reserve: number = acceptStaged(read(second, second === 1 ? "left" : "right"));
      assert.ok(Math.abs(reserve - (1 - 0.5 * share / (size + 1 + share))) < 1e-12);
    }
    assert.deepEqual(initial, { names: size, dryReads: 0, wetReads: 1 });
    assert.equal(names, size);
  });

  test("a drawn chain has no more reserve than by second differences of its places", (): void => {
    for (let seed: number = 1; seed <= 40; ++seed) {
      const size: number = [0.1, 1, 10, 1][seed % 4]!;
      const props: IAsked = draw(seed, size);
      const { interval: { end } } = props.schedule.phases[0]!;
      const { parts, read } = prepare(props);
      assert.deepEqual([parts[0]!.start, parts.at(-1)!.end], [0, end]);
      for (let step: number = 1; step < 20; ++step) {
        const second: number = (step / 20) * end;
        const [found, expected] = [acceptStaged(read(second, "right")), truth(props, second)];
        assert.ok(found <= expected + 1e-3 * size, `seed ${seed} at ${second}: ${found} above ${expected}`);
        assert.ok(found >= expected - 1e-3 * size, `seed ${seed} at ${second}: ${found} below ${expected}`);
      }
    }
  });

  test.each([0.01, 1, 100])("a mass on a circle presses farther out by its height over the fall, at size %s", (size): void => {
    const [radius, height, rate] = [0.1 * size, size, 1.5 / Math.sqrt(size)];
    const end: number = (2 * Math.PI) / rate;
    const links = [{ mass: point(1e-9, ORIGIN.position) }, {
      mass: point(5, { x: radius, y: 0, z: 0 }), joint: { motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: { x: 0, y: height, z: 0 } },
    }];
    const expected: number = 0.4 * size - radius * (1 + (height * rate * rate) / 9.81);
    const least: number = leastOf({ ...stand(chain(links, 0.4 * size, 0.8), [[0, (rate * 180) / Math.PI]], end), tolerance: 1e-3 * size });
    assert.ok(Math.abs(least - expected) <= 1.5e-3 * size, `${least} is not ${expected}`);
  });

  test("a quiet movement holds, and a wild one does not", (): void => {
    const links = [{ mass: point(60, { x: 0, y: 0.5, z: 0 }) }, {
      mass: point(6, { x: 0, y: -0.4, z: 0 }), joint: { motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, at: { x: 0, y: 1, z: 0 } },
    }];
    assert.ok(leastOf(stand(chain(links, 0.12, 0.8), [[0, 12, -4]], 3)) > 0);
    assert.ok(leastOf(stand(chain(links, 0.12, 0.8), [[0, 500, -170]], 3)) < 0);
  });

  test("a force from outside moves the place that is pressed by its moment over the weight", (): void => {
    const links = [{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }];
    const applied = [{ statement: 0, moment: null, at: curve("place", [[0.1], [0.8], [0]], 2), force: curve("place", [[5, 10], [0], [0]], 2) }];
    for (const { second, reserve } of readAll({ ...stand(chain(links, 0.3, 0.8), [], 2), applied }))
      assert.ok(Math.abs(reserve - (0.3 - ((5 + 10 * second) * 0.8) / (20 * 9.81))) < 1e-3);
  });

  test("a wheel that is sped up is held by friction alone", (): void => {
    const links = [{ mass: point(10, ORIGIN.position) }, {
      mass: { mass: 5, centre: ORIGIN.position, moments: { x: 0.1, y: 0.2, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
      joint: { motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0.5, z: 0 } },
    }];
    const spin = (friction: number, moment: number): number =>
      leastOf(stand(chain(links, 0.2, friction), [[0, 0, (moment / 0.2 / 2) * (180 / Math.PI)]], 1, plate(100, friction)));
    // 147 newtons on corners at 0.283 metres hold up to 41.6 newton metres times the friction.
    const left: number = spin(0.5, 10);
    assert.ok(left > 0 && left < 0.2, `${left} m`);
    assert.equal(spin(0.5, 25), -Infinity);
  });

  test("a sled stands on its friction in motion alone, and its reserve goes ahead with the slowing", (): void => {
    const sled = (slowing: number, moved?: boolean, weightless: boolean = false): IAsked => {
      const still: IAsked = stand(chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.2), [], 1, plate(100, 0.2));
      const place: IAutoMovieStagedCurve = curve("place", [[0, 2, -slowing / 2], [0], [0]], 1);
      const staging: IAsked["staging"] = {
        ...still.staging,
        staging: weightless ? { ...still.staging.staging, gravity: ORIGIN.position } : still.staging.staging,
        // It slides ahead, so what bears it leaves that direction open.
        statements: still.staging.statements.map((one) => ({ ...one, statement: { ...one.statement, hold: { x: { type: "open" } } } as typeof one.statement })),
      };
      return { ...still, staging, pieces: still.pieces.map((one) => (one.body === 1 ? { ...one, place } : one)), ...(moved && { moved }) };
    };
    const glide = (...args: Parameters<typeof sled>): number => leastOf(sled(...args));
    // The load presses ahead of the centre by its height times the friction.
    assert.ok(Math.abs(glide(0.2 * 9.81) - 0.2) < 8e-3, `${glide(0.2 * 9.81)} m`);
    // Nothing slides on at the same speed, and no friction of 0.2 stops it sooner.
    assert.ok(glide(0) < 0 && glide(0.3 * 9.81) < 0);
    // Whoever pushes it gives what its way asks, and its weight lies 0.3 m inside its rim.
    for (const slowing of [0, 0.2 * 9.81, 0.3 * 9.81])
      assert.ok(Math.abs(glide(slowing, true) - 0.3) < 1e-3, `${glide(slowing, true)} m at ${slowing}`);
    // Only the place of its centre counts then, so each of the seconds takes one walk along its links.
    const walksOf = (moved?: boolean): number => {
      const props: IAsked = sled(0.2 * 9.81, moved);
      let walks: number = 0;
      const pieces = props.pieces.map((one) => one.body !== 1 ? one : {
        ...one,
        get still(): Float64Array {
          ++walks;
          return one.still;
        },
      });
      const { read } = prepare({ ...props, pieces });
      walks = 0;
      for (const second of seenSeconds({ start: 0, end: 1 }, []))
        acceptStaged(read(second, second === 1 ? "left" : "right"));
      return walks;
    };
    const [pushed, free] = [walksOf(true), walksOf()];
    assert.equal(pushed, 31);
    assert.ok(free > 1.5 * pushed, `${pushed} walks instead of ${free}`);
    // Without a weight nothing is left to bear, and no friction holds what has to stop itself.
    assert.equal(glide(0.2 * 9.81, true, true), Infinity);
    assert.ok(glide(0.2 * 9.81, false, true) < 0);
  });

  test.each([8, 16])("%i sliding patches change the reserve even when the bearer stands still", (count) => {
    const top = plate(0.5, 0.6);
    const bottom = chain([{ mass: point(8, ORIGIN.position) }], 0.5, 0.6);
    const base = stand(bottom, [], 1, top);
    const contact = acceptStaged(AutoMovieKinematicsContactReading.read(base))[0]!;
    for (let index = 0; index < count; ++index) {
      const speed = (index % 2 ? -1 : 1) * (1.25 + index / count);
      const moving = { ...base.pieces[1]!, place: curve("place", [[0, speed], [0], [0]], 1) };
      const patches = {
        sites: [
          { at: ORIGIN, site: top.sites![0]!, solid: null },
          { at: { ...ORIGIN, rotation: { x: 1, y: 0, z: 0, w: 0 } }, site: bottom.sites![0]!, solid: null },
        ],
        motions: [null, moving], tolerance: base.tolerance,
      } as const;
      const check = (moves: IAutoMovieResolvedPieces | null) => {
        const contacts = [{ ...contact, moves, patches }];
        const reader = acceptStaged(prepareReserveReader({ ...base, contacts }));
        assert.equal(reader.within, undefined);
        return [0, 0.25, 1, 0.5, 0.25, 0].map((second) =>
          acceptStaged(reader.read(second, second === 1 ? "left" : "right")));
      };
      // The two moving outlines, not a representative frame, locate the intersection.
      const actual = check(null);
      assert.deepEqual(actual, check(moving));
      assert.ok(actual[0]! > 0 && actual[1]! < actual[0]!);
      assert.equal(actual[2], -Infinity);
      assert.equal(actual[0], actual.at(-1));
    }
  });

  test.each([1.5, 2.1, 8])("an excursion beyond a corner keeps its radial miss after translating %s m", (shift) => {
    const bottom = chain([{ mass: point(8, ORIGIN.position) }], 0.25, 0.6);
    const base = stand(bottom, [], 1);
    const { at } = acceptStaged(AutoMovieKinematicsContactReading.read(base))[0]!;
    for (const offset of [0, shift, -shift]) {
      const translate = { x: offset, y: 0, z: -offset };
      const contacts = [{ moves: null, at: {
        ...at, normal: { x: 0, y: 1, z: 0 },
        corners: at.corners.map((p) => add(p, translate)),
      } }];
      const peak = 0.25 + 8e-5;
      const row = (v: number) => [v, 4 * peak, -4 * peak];
      const pieces = [base.pieces[0]!, {
        ...base.pieces[1]!, place: curve("place", [row(offset), [0], row(-offset)], 1),
      }];
      const reader = acceptStaged(prepareReserveReader({
        ...base, contacts, pieces, tolerance: 1e-5, moved: true,
      }));
      const first = acceptStaged(reader.read(0, "right"));
      assert.ok(first > 0);
      assert.equal(reader.within?.(reader.parts[0]!), false);
      const miss = acceptStaged(reader.read(0.5, "right"));
      assert.ok(miss < -1e-4 && Math.abs(miss + 8e-5 * Math.SQRT2) < 1e-12);
      assert.ok(acceptStaged(reader.read(1, "left")) > 0);
      assert.equal(acceptStaged(reader.read(0.5, "left")), miss);
    }
  });

  test("a driven load beyond a patch keeps its distance to the rim without a fictitious reaction", () => {
    const top = plate(0.5, 0.6);
    const bottom = chain([{ mass: point(8, ORIGIN.position) }], 0.5, 0.6);
    const base = stand(bottom, [], 1, top);
    const contact = acceptStaged(AutoMovieKinematicsContactReading.read(base))[0]!;
    for (const direction of [-1, 1]) {
      const moving = { ...base.pieces[1]!, place: curve("place", [[0, 1.5 * direction], [0], [0]], 1) };
      const patches = {
        sites: [
          { at: ORIGIN, site: top.sites![0]!, solid: null },
          { at: { ...ORIGIN, rotation: { x: 1, y: 0, z: 0, w: 0 } }, site: bottom.sites![0]!, solid: null },
        ],
        motions: [null, moving], tolerance: base.tolerance,
      } as const;
      const contacts = [{ ...contact, moves: moving, patches }];
      const reader = acceptStaged(prepareReserveReader({
        ...base, pieces: [base.pieces[0]!, moving], contacts, moved: true,
      }));
      for (const second of [0, 0.5, 1, 0.75, 0.5, 0]) {
        const side = second === 1 ? "left" : "right";
        const distance = 0.5 - 1.5 * second;
        const reserve = acceptStaged(reader.read(second, side));
        assert.ok(Math.abs(reserve - distance) < 1e-10, String(reserve));
        if (distance < 0) assert.equal(acceptStaged(reader.read(second, side, false)), reserve);
        if (second >= 0.75)
          assert.deepEqual(reader.limits(second, side, { body: "chain", part: "link-0" }), []);
      }
    }
  });

  test("a phase of a few microseconds is read like any other", (): void => {
    const links = [{ mass: point(10, { x: 0, y: 0.5, z: 0 }) }, {
      mass: point(1, { x: 0.3, y: 0, z: 0 }), joint: { motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0.8, z: 0 } },
    }];
    const read: readonly IRead[] = readAll(stand(chain(links, 0.3, 0.8), [[0, 20]], 4e-6));
    // A moving interval includes its midpoint even when shorter than one frame.
    assert.deepEqual(read.map(({ second }) => second), [0, 2e-6, 4e-6]);
    // The arm turns by nothing in that time, and its mass lies 0.3 of 11 kilograms aside.
    for (const { reserve } of read) assert.ok(Math.abs(reserve - (0.3 - 0.3 / 11)) < 5e-3, `${reserve}`);
  });

  test("contacts that lean against each other are read as well", (): void => {
    const asked: IAsked = leaning();
    const { read } = prepare(asked);
    for (const second of [0.2, 0.6, 1, 1.4, 1.8]) {
      const reserve: number = acceptStaged(read(second, "right"));
      assert.ok(reserve >= 0 && Math.abs(reserve - truth(asked, second)) <= 2e-3);
    }
  });

  test("a bearer that shifts carries the contacts along, and its push moves the place that is pressed", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0.05, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const steady: IAsked = stand(rig, [], 2, plate(100, 0.8), 0.4);
    for (const { reserve } of readAll(steady)) assert.ok(Math.abs(reserve - 0.25) < 1e-6);
    // Both speed up along X by 0.6 metres per second squared.
    const place: IAutoMovieStagedCurve = curve("place", [[0, 0.4, 0.3], [0], [0]], 2);
    const expected: number = 0.3 - Math.abs(0.05 - (0.5 * 0.6) / 9.81);
    for (const { reserve } of readAll({ ...steady, pieces: steady.pieces.map((one) => ({ ...one, place })) }))
      assert.ok(Math.abs(reserve - expected) < 1e-3);
  });

  test("a short interval in an independent load leaves steady support unchanged", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0.05, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const steady = stand(rig, [], 1, plate(100, 0.8), 0.4);
    const first = 0.75;
    const last = first + 1e-9;
    const force: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, first, last, 1),
      coefficients: new Float64Array(36),
    };
    let reads = 0;
    const watched = {
      ...steady,
      pieces: steady.pieces.map((one) => {
        const place = one.place;
        if (one.body !== 1 || place === null) return one;
        return { ...one, place: {
          ...place,
          get coefficients() {
            ++reads;
            return place.coefficients;
          },
        } };
      }),
    };
    const whole = prepare(watched);
    const cut = prepare({ ...watched, applied: [{ statement: 0, force, moment: null }] });
    reads = 0;
    acceptStaged(whole.read(first, "right"));
    assert.equal(reads, 2);
    reads = 0;
    acceptStaged(cut.read(first, "right"));
    assert.equal(reads, 3);
    acceptStaged(cut.read(last, "left"));
    assert.equal(reads, 3);
    const middle = (first + last) / 2;
    const found = [last, middle, first, middle, last].flatMap((second) =>
      (["left", "right"] as const).map((side) => ({
        second, side,
        whole: acceptStaged(whole.read(second, side)),
        cut: acceptStaged(cut.read(second, side)),
      })),
    );
    // The 30 cm patch and 5 cm offset travel together at constant velocity.
    for (const one of found) {
      assert.ok(Math.abs(one.whole - 0.25) < 1e-6);
      assert.ok(Math.abs(one.cut - 0.25) < 1e-6, `${one.second} ${one.side}: ${one.cut} m`);
    }
  });

  test("a knot of the body beside a frame of what presses on it leaves steady support unchanged", (): void => {
    // The forces of loose bodies change at each sixtieth. The body has a knot of its own, found beside the 24th.
    const [frame, knot, speed] = [24 / 60, 24 / 60 + 1e-12, 0.4];
    // Its mass passes the origin there, so its place is the difference of two that are rounded apart.
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: -speed * frame, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const steady: IAsked = stand(rig, [], 1, plate(100, 0.8), speed);
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, knot, 1),
      coefficients: Float64Array.from([0, speed * knot].flatMap((x) => [x, speed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])),
    };
    const force: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.from({ length: 61 }, (_, index) => index / 60),
      coefficients: Float64Array.from(Array.from({ length: 60 }, () => [0, 0, 0, 0, -10, 0, 0, 0, 0, 0, 0, 0]).flat()),
    };
    const { parts, read } = prepare({
      ...steady, applied: [{ statement: 0, force, moment: null }],
      pieces: steady.pieces.map((one) => (one.body === 1 ? { ...one, place } : one)),
    });
    assert.ok(parts.some(({ start, end }) => start === frame && end === knot));
    for (const [second, side] of [[frame, "left"], [frame, "right"], [knot, "left"], [knot, "right"]] as const) {
      const reserve: number = acceptStaged(read(second, side));
      assert.ok(Math.abs(reserve - (0.3 - speed * frame)) < 1e-6, `${second} ${side}: ${reserve} m`);
    }
  });

  test.each([Infinity, -Infinity])("a push of %s N, beyond the number range, is distinct from a physical reserve", (push) => {
    const base = stand(chain([{ mass: point(1, ORIGIN.position) }], 0.3, 0.8), [], 1);
    const force = curve("place", [[push], [0], [0]], 1);
    const reader = prepare({ ...base, applied: [{ statement: 0, force, moment: null }] });
    for (const exact of [false, true]) {
      const result = reader.read(0.5, "right", exact);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), [["range", 0.5]]);
      assert.deepEqual(reader.limits(0.5, "right", { body: "chain", part: "link-0" }), []);
    }
  });

  test("the signed reserve and its friction finding share one applied load per side", () => {
    const base = stand(chain([{ mass: point(1, ORIGIN.position) }], 0.3, 0.8), [], 2);
    const coefficients = new Float64Array(24);
    coefficients[12] = 20;
    for (const count of [16, 32]) {
      let reads = 0;
      const force: IAutoMovieStagedCurve = {
        kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
        get coefficients() { ++reads; return coefficients; },
      };
      const reader = prepare({ ...base, applied: [{ statement: 0, force, moment: null }] });
      reads = 0;
      for (let i = 0; i < count; ++i) {
        const second = 1 + i / count;
        assert.equal(acceptStaged(reader.read(second, "right", false)), -Infinity);
        assert.equal(acceptStaged(reader.read(second, "right")), -Infinity);
        const limits = reader.limits(second, "right", { body: "chain", part: "link-0" });
        assert.deepEqual(limits.map(({ field }) => field), ["friction"]);
        assert.ok(Math.abs(limits[0]!.asked!.value - 20 / 9.81) < 1e-10);
        assert.equal(reads, i + 1);
      }
      assert.equal(acceptStaged(reader.read(1, "right")), -Infinity);
      assert.ok(Math.abs(acceptStaged(reader.read(1, "left")) - 0.3) < 1e-6);
      assert.equal(acceptStaged(reader.read(1, "right")), -Infinity);
      assert.equal(reads, count + 3);
    }
  });

  test("a tied standing miss names its opening load without repeating either endpoint", (): void => {
    const base = stand(chain([{ mass: point(1, ORIGIN.position) }], 0.3, 0.8), [], 2);
    const push = curve("place", [[20], [0], [0]], 2);
    const named = { body: "chain", part: "link-0" };
    const fresh = prepare({ ...base, applied: [{ statement: 0, force: push, moment: null }] });
    const expected = fresh.limits(0, "right", named);
    assert.deepEqual(expected.map(({ field }) => field), ["friction"]);
    let reads = 0;
    const force: IAutoMovieStagedCurve = {
      ...push,
      get coefficients() { ++reads; return push.coefficients; },
    };
    const reader = prepare({ ...base, keepOpening: true, applied: [{ statement: 0, force, moment: null }] });
    reads = 0;
    assert.equal(acceptStaged(reader.read(0, "right", false)), -Infinity);
    assert.equal(acceptStaged(reader.read(2, "left", false)), -Infinity);
    assert.equal(reads, 2);
    assert.deepEqual(reader.limits(0, "right", named), expected);
    assert.deepEqual(reader.limits(2, "left", named), fresh.limits(2, "left", named));
    assert.equal(reads, 2);
    reader.limits(-0, "right", named);
    reader.limits(0, "left", named);
    assert.equal(reads, 4);
    assert.equal(acceptStaged(reader.read(0, "right")), -Infinity);
    assert.equal(reads, 5);
  });

  test("without permission to retain the opening load a later diagnosis reads the changed force", (): void => {
    const base = stand(chain([{ mass: point(1, ORIGIN.position) }], 0.3, 0.8), [], 2);
    const force = curve("place", [[20], [0], [0]], 2);
    const reader = prepare({ ...base, applied: [{ statement: 0, force, moment: null }] });
    assert.equal(acceptStaged(reader.read(0, "right", false)), -Infinity);
    force.coefficients[0] = 0;
    assert.ok(acceptStaged(reader.read(2, "left", false)) >= 0);
    assert.deepEqual(reader.limits(0, "right", { body: "chain", part: "link-0" }), []);
  });

  test("an applied force lasting one clock step keeps both sides of its cuts", (): void => {
    const rig = chain([{ mass: point(1, ORIGIN.position) }], 0.3, 0.8);
    const steady = stand(rig, [], 2);
    const start = 1;
    const end = start + Number.EPSILON;
    const coefficients = new Float64Array(36);
    // A horizontal 20 N push exceeds the available 0.8 * 9.81 N of friction.
    coefficients[12] = 20;
    const force: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, start, end, 2), coefficients,
    };
    const reader = prepare({ ...steady, applied: [{ statement: 0, force, moment: null }] });
    assert.ok(reader.parts.some((part) => part.start === start && part.end === end));
    for (const second of [end, start, end])
      for (const side of ["left", "right"] as const) {
        const during = (second === start) === (side === "right");
        const reserve = acceptStaged(reader.read(second, side));
        if (during) assert.equal(reserve, -Infinity);
        else assert.ok(Math.abs(reserve - 0.3) < 1e-6);
      }
  });

  test("a real acceleration between equal endpoint rates still exceeds friction", (): void => {
    const rig = chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const steady = stand(rig, [], 1, plate(100, 0.8));
    const first = 0.75;
    const last = first + 1e-9;
    const duration = last - first;
    // A cubic starts and ends at rest. Its acceleration changes from 24 to -24
    // m/s², both beyond friction, though the distance rounds away at x = 1.
    const coefficients = new Float64Array(36);
    coefficients[0] = coefficients[12] = coefficients[24] = 1;
    coefficients[14] = 12;
    coefficients[15] = -8 / duration;
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, first, last, 1), coefficients,
    };
    const { read } = prepare({ ...steady, pieces: steady.pieces.map((one) => ({ ...one, place })) });
    assert.ok(acceptStaged(read(first, "left")) > 0);
    assert.ok(acceptStaged(read(last, "right")) > 0);
    assert.equal(acceptStaged(read(first, "right")), -Infinity);
    assert.equal(acceptStaged(read(last, "left")), -Infinity);
  });

  test("a bearer that turns takes its contacts with it", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0.05, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const still: IAsked = stand(rig, [], 2);
    const attitude: IAutoMovieStagedCurve = curve("attitude", [[0], [0, 0.1], [0], [1]], 2);
    // 0.2 radians a second press a tenth of a millimetre farther out, and the corners are followed within 5.
    for (const { reserve } of readAll({ ...still, pieces: still.pieces.map((one) => ({ ...one, attitude })) }))
      assert.ok(Math.abs(reserve - 0.25) < 8e-3, `${reserve}`);
  });

  test("an unknown mass or friction is missing and never a yes", (): void => {
    const rig: IAutoMovieRig = chain([{ mass: point(20, { x: 0, y: 0.5, z: 0 }) }], 0.3, 0.8);
    const light: IAutoMovieRig = { ...rig, links: [{ ...rig.links[0]!, mass: null }] };
    // Where one side alone states a friction it counts, so neither does here.
    for (const asked of [stand(light, [], 2), stand(chain([{ mass: point(20, ORIGIN.position) }], 0.3), [], 2, plate(100))])
      assert.deepEqual(refuseStaged(prepareReserveReader({ ...asked, contacts: acceptStaged(AutoMovieKinematicsContactReading.read(asked)) })).map(({ kind }) => kind), ["missing"]);
  });
});

test("a short reversal of acceleration crosses both edges of a 60 mm support", (): void => {
  const start = 5.239999999999999;
  const end = 5.2401592009883355;
  const span = end - start;
  const height = 0.52;
  const half = 0.03;
  const over = 0.0012757398155073783;
  const acceleration = (half + over) * 9.81 / height;
  // x'' goes linearly from +a to -a. Both endpoint velocities vanish.
  const travel = acceleration * (span * span) / 6;
  const base = chain([
    { mass: point(0, ORIGIN.position) },
    {
      mass: point(20, { x: 0, y: height, z: 0 }),
      joint: { motion: "slide", at: ORIGIN.position, direction: { x: 1, y: 0, z: 0 } },
    },
  ], half, 1);
  const props = stand({
    ...base,
    sites: [{
      ...base.sites![0]!,
      surface: {
        type: "patch",
        outline: [{ x: -half, z: -0.06 }, { x: half, z: -0.06 }, { x: half, z: 0.06 }, { x: -half, z: 0.06 }],
      },
    }],
  }, [[0]], 6);
  const way: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, start, end, 6),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, acceleration / 2, -acceleration / (3 * span), travel, 0, 0, 0),
  };
  const pieces = [props.pieces[0]!, { ...props.pieces[1]!, coordinates: [way] }];
  // The pressure centre is x - h x'' / g. Read the two sides out of order.
  const { read } = prepare({ ...props, pieces });
  for (const [second, side, expected] of [
    [end, "left", -over - travel], [start, "left", half],
    [start, "right", -over], [end, "right", half - travel],
    [(start + end) / 2, "right", half - travel / 2],
  ] as const) {
    const exact = acceptStaged(read(second, side, true));
    assert.ok(Math.abs(exact - expected) <= 1e-8, `${exact} m at ${second} s from the ${side}`);
    const quick = acceptStaged(read(second, side, false));
    if (expected < 0) assert.ok(Math.abs(quick - expected) <= 1e-8);
    else assert.ok(quick >= 0);
  }
});

test.each([8, 16])("reserve samples skip %i unrelated massless channels and reuse alternating steps", (count) => {
  const run = (loaded: boolean, speed: number) => {
    const rig = chain([
      { mass: point(20, { x: 0, y: 0.5, z: 0 }) },
      ...Array.from({ length: count }, (_, index) => ({
        mass: point(loaded && index === count - 1 ? 2 : 0, ORIGIN.position),
        joint: { motion: "turn" as const, at: { x: 0, y: 0.1, z: 0 }, direction: { x: 0, y: 0, z: 1 } },
      })),
    ], 0.25, 1);
    const props = stand(rig, Array.from({ length: count }, () => [0, speed]), 2);
    let reads = 0;
    let roots = 0;
    const pieces = props.pieces.map((piece) => {
      const place = piece.place;
      if (!place || piece.body !== 1) return piece;
      return {
        ...piece,
        place: { ...place, get coefficients() { ++roots; return place.coefficients; } },
        coordinates: piece.coordinates.map((curve) => curve && {
          ...curve,
          get coefficients() { ++reads; return curve.coefficients; },
        }),
      };
    });
    const reader = prepare({ ...props, pieces });
    const plain = prepare(props);
    const sample = (second: number) => {
      const result = reader.read(second, "right", true);
      assert.deepEqual(result, plain.read(second, "right", true));
      return acceptStaged(result);
    };
    reads = roots = 0;
    const a = sample(0.125);
    const b = sample(0.5);
    assert.ok(roots > 0);
    if (loaded) assert.ok(reads > 0);
    else {
      assert.equal(reads, 0);
      assert.ok(Math.abs(a - 0.25) <= props.tolerance && Math.abs(b - 0.25) <= props.tolerance);
    }
    reads = roots = 0;
    assert.equal(sample(0.125), a);
    assert.equal(sample(0.5), b);
    assert.equal(roots, 0);
    assert.equal(reads, 0);
    return [a, b];
  };
  const first = run(false, 5);
  assert.deepEqual(run(false, -5), first);
  assert.notDeepEqual(run(true, 5), first);
  assert.deepEqual(run(false, 5), first);
});
