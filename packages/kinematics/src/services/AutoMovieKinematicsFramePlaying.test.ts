import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
import { drapeBody } from "../internal/test/drapeBody";
import { drawRig } from "../internal/test/drawRig";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsFramePlaying } from "./AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const TILTED: IAutoMovieQuaternion = { x: 0.48, y: 0, z: 0.36, w: 0.8 };
const SECONDS: readonly number[] = [0.11, 0.37, 0.83, 1.24, 1.71, 2.13, 2.77];

describe("Following frames of a motion", (): void => {
  const follow = (motion: IAutoMovieStagedMotion, ...frames: readonly IAutoMovieFrameReference[]) => acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames }));
  const whole = (motion: IAutoMovieStagedMotion) => acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
  test.each([8, 16])("an empty frame selection reads no bodies over %i requests", (count) => {
    const motion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    let reads = 0;
    const reader = follow({ ...motion, get bodies() { ++reads; return motion.bodies; } });
    const requests = Array.from({ length: count }, (_, i) => ({ second: i / count }));
    assert.deepEqual(reader.batch(requests), requests.map(() => []));
    assert.deepEqual(reader.read(requests[0]!), []);
    assert.equal(reads, 0);
  });
  const on = (body: number, frame?: string): IAutoMovieFrameReference => ({ type: "body", body: `body-${body}`, ...(frame === undefined ? {} : { frame }) });
  const beside = (from: IAutoMovieFrameReference, position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = UPRIGHT): IAutoMovieFrameReference => ({ type: "offset", from, by: { position, rotation } });
  const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, error: number): void => assert.ok(AutoMovieGeometryVector3.distance(a, b) <= error, `${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
  /** Degrees about each world axis from one attitude to another. */
  const turnOf = (from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): IAutoMovieVector3 => {
    const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(to, { x: -from.x, y: -from.y, z: -from.z, w: from.w });
    return AutoMovieGeometryVector3.scale({ x, y, z }, (2 * Math.sign(w)) / AutoMovieGeometryQuaternion.DEG2RAD);
  };
  const linkOf = (frames: Float64Array, link: number): { readonly position: IAutoMovieVector3; readonly rotation: IAutoMovieQuaternion } => {
    const [x, y, z, a, b, c, w] = frames.subarray(7 * link, 7 * link + 7);
    return { position: { x: x!, y: y!, z: z! }, rotation: { x: a!, y: b!, z: c!, w: w! } };
  };

  test("a site is where the whole body has it", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, body: string, link: string])[] = [
      [PERSON_LIFTS_STAGING, "person", "left-foot"], [HORSE_TROTS_STAGING, "horse", "fore-left-lower"], [EXCAVATOR_DIGS_STAGING, "excavator", "bucket"],
    ];
    for (const [declared, body, link] of cases) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 4));
      const [frame] = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames: [{ type: "body", body, frame: link }] })).read({ second: 1.3 });
      const number: number = motion.bodies.findIndex((one) => one.id === body);
      const sample = whole(motion).read({ second: 1.3 }).bodies[number];
      const first: number = motion.bodies[number]?.rig.links.findIndex((one) => one.id === link) ?? -1;
      assert.ok(frame && sample?.type === "present");
      near(frame.at.position, linkOf(sample.frames, first).position, 1e-9);
    }
  });

  test("every link and site has the place and the speed that the whole body has, from both sides", (): void => {
    const chain = drawRig(Array.from({ length: 40 }, (_, link) => link - 1));
    for (const rigs of [[EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG, GROUND_RIG], [chain, EXCAVATOR_RIG, FOUR_LEGGED_RIG, chain]]) {
      const motion: IAutoMovieStagedMotion = carryMotion(4, rigs);
      const player = whole(motion);
      motion.bodies.forEach(({ rig }, number) => {
        const sites = (rig.rig.sites ?? []).flatMap(({ id, on: owner }, site) => (owner.type === "link" ? [{ id, link: rig.sites[site]!.link, frame: owner.frame }] : []));
        const places = [...rig.links.map(({ id }, link) => ({ id, link, frame: { position: NONE, rotation: UPRIGHT } })), ...sites];
        const reader = follow(motion, ...places.map(({ id }) => on(number, id)));
        for (const second of [0, ...SECONDS, 1, 2, 3])
          for (const side of ["left", "right"] as const) {
            const body = player.read({ second, side, rates: true }).bodies[number]!;
            assert.ok(body.type === "present");
            reader.read({ second, side }).forEach((found, index) => {
              const { link, frame } = places[index]!;
              const own = linkOf(body.frames, link);
              const [vx, vy, vz, wx, wy, wz] = body.velocities!.subarray(6 * link, 6 * link + 6);
              const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(own.rotation, frame.position);
              const spin: IAutoMovieVector3 = { x: wx!, y: wy!, z: wz! };
              assert.ok(found);
              if (index < rig.links.length) assert.deepEqual(found.at.position, own.position);
              near(found.at.position, AutoMovieGeometryVector3.add(own.position, arm), 1e-13);
              near(turnOf(AutoMovieGeometryQuaternion.multiply(own.rotation, frame.rotation), found.at.rotation), NONE, 1e-12);
              near(found.velocity.linear, AutoMovieGeometryVector3.add({ x: vx!, y: vy!, z: vz! }, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(spin, arm), AutoMovieGeometryQuaternion.DEG2RAD)), 1e-10);
              near(found.velocity.angular, spin, 1e-10);
            });
          }
      });
    }
  });

  test("a frame between two others is their mean", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    const track = (side: string): IAutoMovieFrameReference => ({ type: "body", body: "excavator", frame: `track-${side}` });
    const members = [{ frame: track("left"), weight: 3 }, { frame: track("right"), weight: 1 }];
    const [frame] = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames: [{ type: "between", members }] })).read({ second: 0 });
    assert.ok(Math.abs((frame?.at.position.x ?? 0) - 0.5) < 1e-9);
  });

  test("the speed of each kind of frame is the slope of its place and attitude", (): void => {
    const rigs = [BALL_AND_SLIDE_RIG, BALL_AND_SLIDE_RIG, BALL_AND_SLIDE_RIG, BALL_AND_SLIDE_RIG];
    const reader = follow(
      carryMotion(5, rigs), on(2, "shade"), beside(on(3, "arm"), { x: 0.3, y: -0.2, z: 0.4 }, TILTED), { type: "mass", bodies: ["body-0", "body-3"] },
      { type: "between", members: [{ frame: on(1), weight: 2 }, { frame: beside(on(1), { x: 0.4, y: 0, z: 0 }, TILTED), weight: 1 }] },
      { type: "aimed", from: on(0, "arm"), axis: { x: 0, y: 0, z: 1 }, toward: beside(on(1, "shade"), { x: 0, y: 4, z: 0 }) },
      { type: "aimed", from: on(3), axis: { x: 1, y: 0, z: 0 }, toward: beside({ type: "world" }, { x: 9, y: 1, z: 2 }), upright: { axis: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 1, z: 0 } } },
    );
    const h: number = 1e-5;
    for (const second of SECONDS) {
      const [before, at, after] = [second - h, second, second + h].map((one) => reader.read({ second: one }));
      at!.forEach((found, index) => {
        const [a, b] = [before![index]!, after![index]!];
        assert.ok(found);
        near(found.velocity.linear, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(b.at.position, a.at.position), 1 / (2 * h)), 1e-4);
        near(found.velocity.angular, AutoMovieGeometryVector3.scale(turnOf(a.at.rotation, b.at.rotation), 1 / (2 * h)), 1e-2 + 1e-4 * AutoMovieGeometryVector3.length(found.velocity.angular));
      });
    }
  });

  test("a frame that stays from another moment stands still where it was then", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(7);
    const event = motion.events[0]!;
    const holds = { path: ["holds"], passes: [] };
    const step = (pass: number) => ({ path: ["walk", "left", "lift"], passes: [pass] });
    const staged: IAutoMovieStagedMotion = {
      ...motion,
      instants: [...motion.instants, { statement: { path: ["late"], passes: [] }, second: 2.4 }, ...[0.3, 0.9, 1.6].map((second, pass) => ({ statement: step(pass), second }))],
      events: [event, { ...event, second: 1.25, statement: { path: ["swap"], passes: [] }, kind: "change", relation: -1 }, { ...event, second: 1.75, statement: { path: ["swap"], passes: [] }, kind: "change", relation: -1 }, { ...event, second: 2.5, statement: holds, kind: "end" }],
    };
    const moments: readonly (readonly [IAutoMovieInstantReference, number])[] = [
      [{ type: "instant", id: "late" }, 2.4], [{ type: "instant", id: "late", offset: -0.7 }, 1.7],
      [{ type: "edge", statement: "holds", side: "begin" }, 0.5], [{ type: "edge", statement: "holds", side: "end", offset: 0.25 }, 2.75],
      [{ type: "edge", statement: "swap", side: "begin" }, 1.25], [{ type: "edge", statement: "swap", side: "end" }, 1.75],
      [{ type: "instant", id: "left/lift", pass: 1 }, 0.9], [{ type: "instant", id: "left/lift", pass: -1 }, 1.6],
      [{ type: "between", from: { type: "instant", id: "start" }, to: { type: "instant", id: "late" }, share: 0.25 }, 0.6],
    ];
    const hand: IAutoMovieFrameReference = on(2, TWO_LEGGED_RIG.links.at(-1)!.id);
    const [reader, own] = [follow(staged, ...moments.map(([at]): IAutoMovieFrameReference => ({ type: "held", frame: hand, at }))), follow(staged, hand)];
    for (const second of [0, 1.3, 3])
      reader.read({ second }).forEach((found, index) => {
        const then = own.read({ second: moments[index]![1] })[0]!;
        assert.ok(found);
        near(found.at.position, then.at.position, 1e-12);
        near(turnOf(then.at.rotation, found.at.rotation), NONE, 1e-10);
        assert.deepEqual([AutoMovieGeometryVector3.length(found.velocity.linear), AutoMovieGeometryVector3.length(found.velocity.angular)], [0, 0]);
      });
    // A moment inside another one: the hand where it was, as seen from a link that moves on.
    const [inner] = follow(staged, { type: "between", members: [{ frame: { type: "held", frame: hand, at: { type: "instant", id: "late" } }, weight: 1 }, { frame: { type: "world" }, weight: 1 }] }).read({ second: 1 });
    assert.ok(inner);
    near(inner.at.position, AutoMovieGeometryVector3.scale(own.read({ second: 2.4 })[0]!.at.position, 0.5), 1e-12);
  });

  test("a frame without a place takes none from the others", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(4);
    const third = motion.bodies[2]!;
    const interval = { start: 1, end: 2 };
    const late: IAutoMovieStagedMotion = {
      ...motion, bodies: [...motion.bodies.slice(0, 2), { ...third, exists: [interval], placements: [third.placements[1]!] }],
      orders: [[0, 1], [0, 1, 2], [0, 1]].map((bodies, start) => ({ interval: { start, end: start + 1 }, bodies: Int32Array.from(bodies) })),
    };
    const frames: readonly IAutoMovieFrameReference[] = [on(0), on(2), { type: "between", members: [{ frame: on(1), weight: 1 }, { frame: on(2), weight: 0.2 }] }];
    const [reader, alone] = [follow(late, ...frames), follow(late, on(0))];
    const seen = (second: number, side: "left" | "right" = "right"): readonly boolean[] => reader.read({ second, side }).map((one) => one !== null);
    for (const read of [seen(0.5), seen(1, "left"), seen(2)]) assert.deepEqual(read, [true, false, false]);
    for (const read of [seen(1), seen(1.5), seen(2, "left")]) assert.deepEqual(read, [true, true, true]);
    for (const second of [0.5, 1.5, 2.5]) assert.deepEqual(reader.read({ second })[0], alone.read({ second })[0]);
    const early = AutoMovieKinematicsFramePlaying.prepare({ motion: late, tolerance: 1e-3, frames: [on(0), { type: "held", frame: on(2), at: { type: "instant", id: "start" } }] });
    const errors = refuseStaged(early);
    for (const second of [0.5, 1.5]) assert.deepEqual(early.value?.read({ second }), [alone.read({ second })[0], null]);
    assert.deepEqual([errors[0]?.kind, errors[0]?.segments, errors[0]?.value], ["reference", ["frames", 1], 0]);
  });

  test("a common mass has with it what the body carries, while it carries it", (): void => {
    const base: IAutoMovieStagedMotion = carryMotion(3, [EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG, BALL_AND_SLIDE_RIG]);
    const fixed = (body: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link: 0, site: -1, transform: { position: NONE, rotation: UPRIGHT } });
    const motion: IAutoMovieStagedMotion = { ...base, relations: [{ ...base.relations[0]!, a: fixed(0), b: fixed(3) }] };
    const [reader, player] = [follow(motion, { type: "mass", bodies: ["body-0"] }), whole(motion)];
    const centre = (second: number, bodies: readonly number[]): IAutoMovieVector3 => {
      let [total, sum] = [0, NONE];
      for (const number of bodies) {
        const body = player.read({ second }).bodies[number]!;
        assert.ok(body.type === "present");
        const { rig } = motion.bodies[number]!;
        rig.links.forEach(({ id }, link) => {
          const mass = rig.rig.links.find((one) => one.id === id)!.mass!;
          const { position, rotation } = linkOf(body.frames, link);
          sum = AutoMovieGeometryVector3.addScaled(sum, AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, mass.centre)), mass.mass);
          total += mass.mass;
        });
      }
      return AutoMovieGeometryVector3.scale(sum, 1 / total);
    };
    // The relation holds from 0.5 to 2.5 s.
    for (const second of [0.2, 2.5, 2.9]) near(reader.read({ second })[0]!.at.position, centre(second, [0]), 1e-12);
    for (const second of [0.5, 1.4, 2.4]) near(reader.read({ second })[0]!.at.position, centre(second, [0, 3]), 1e-12);
  });

  const banner = (seed: number): IAutoMovieStagedMotion => carryMotion(seed, [EXCAVATOR_RIG, CLOTHED_RIG, GROUND_RIG, GROUND_RIG]);
  /** Where the sites of the banner lie in the axes in which its loose parts are stated. */
  const SITES: readonly (readonly [string, IAutoMovieVector3])[] = [["spot", { x: 0.5, y: 0.25, z: 0.5 }], ["patch", { x: 0.375, y: 0.0625, z: 0.125 }], ["knot", { x: 0, y: -0.2, z: 0 }]];

  test("a cloth that rides on a link moves its sites as the link would", (): void => {
    const motion: IAutoMovieStagedMotion = drapeBody(banner(2), 1, (place) => ({ place, speed: NONE }), 1);
    const reader = follow(motion, ...SITES.flatMap(([id, place]) => [beside(on(1, id), { x: 0.2, y: 0.1, z: -0.3 }, TILTED), beside(on(1, "pole"), AutoMovieGeometryVector3.add(place, { x: 0.2, y: 0.1, z: -0.3 }), TILTED), on(1, id), beside(on(1, "pole"), place)]));
    for (const second of SECONDS) {
      const found = reader.read({ second });
      SITES.forEach(([id], index) => {
        const [moved, wanted, site, place] = [0, 1, 2, 3].map((one) => found[4 * index + one]!);
        near(site!.at.position, place!.at.position, 1e-6);
        near(site!.velocity.linear, place!.velocity.linear, 1e-5);
        if (id === "knot") return;
        near(moved!.at.position, wanted!.at.position, 1e-6);
        near(turnOf(wanted!.at.rotation, moved!.at.rotation), NONE, 1e-4);
        near(moved!.velocity.linear, wanted!.velocity.linear, 1e-4);
        near(moved!.velocity.angular, wanted!.velocity.angular, 1e-2);
      });
      // A cord tells its direction and nothing of its twist: `-Y` of its site lies along it.
      const [knot, pole] = [found[10]!, found[11]!];
      near(AutoMovieGeometryQuaternion.rotateVector(knot.at.rotation, { x: 0, y: -1, z: 0 }), AutoMovieGeometryQuaternion.rotateVector(pole.at.rotation, { x: 0, y: -1, z: 0 }), 1e-6);
    }
  });

  test("a cloth in the world has its own place, and its sites the slopes of theirs", (): void => {
    const move = ({ x, y, z }: IAutoMovieVector3, second: number) => ({
      place: { x: x + 0.3 * second * second, y: y + second * (1 + 0.2 * x), z: z - 0.1 * second * second * second + 0.1 * y * second },
      speed: { x: 0.6 * second, y: 1 + 0.2 * x, z: -0.3 * second * second + 0.1 * y },
    });
    const motion: IAutoMovieStagedMotion = drapeBody(banner(6), 1, move);
    const reader = follow(motion, ...SITES.map(([id]) => on(1, id)));
    const h: number = 1e-3;
    for (const second of SECONDS) {
      const [before, at, after] = [second - h, second, second + h].map((one) => reader.read({ second: one }));
      SITES.forEach(([, rest], index) => {
        const { place, speed } = move(rest, second);
        const found = at![index]!;
        near(found.at.position, place, 1e-6);
        near(found.velocity.linear, speed, 1e-5);
        near(found.velocity.angular, AutoMovieGeometryVector3.scale(turnOf(before![index]!.at.rotation, after![index]!.at.rotation), 1 / (2 * h)), 0.1 + 1e-3 * AutoMovieGeometryVector3.length(found.velocity.angular));
      });
    }
  });

  test("a site stays with one half of a cloth that is cut through it", (): void => {
    const base: IAutoMovieStagedMotion = drapeBody(banner(8), 1, (place) => ({ place, speed: NONE }));
    const [cloth, rope] = base.bodies[1]!.loose as readonly [IAutoMovieStagedLoose, IAutoMovieStagedLoose];
    // From 1.5 s on the cloth is parted along the line from point 0 over its middle to point 2, and both halves go apart.
    const origins: readonly number[] = [0, 1, 2, 3, 4, 0, 2, 4];
    const side = (point: number): number => (point === 3 || point > 4 ? 1 : -1);
    const states = [0, 1].flatMap((step) => origins.map((point, at) => ({ place: AutoMovieGeometryVector3.add({ x: cloth.places[3 * point]!, y: cloth.places[3 * point + 1]!, z: cloth.places[3 * point + 2]! }, { x: 0, y: 0, z: 1.5 * step * side(at) }), speed: { x: 0, y: 0, z: side(at) } })));
    const flat = (points: readonly IAutoMovieVector3[]): Float32Array => Float32Array.from(points.flatMap(({ x, y, z }) => [x, y, z]));
    const parted: IAutoMovieStagedLoose = {
      ...cloth, interval: { start: 1.5, end: 3 }, step: 1.5, points: 8, cells: Uint32Array.of(0, 1, 4, 1, 2, 4, 6, 3, 7, 3, 5, 7),
      from: { points: Uint32Array.from(origins.flatMap((point) => [point, point, point])), weights: Float64Array.from(origins.flatMap(() => [1, 0, 0])) },
      places: flat(states.map(({ place }) => place)), speeds: flat(states.map(({ speed }) => speed)),
    };
    const motion: IAutoMovieStagedMotion = {
      ...base, bodies: base.bodies.map((body, number) => (number === 1 ? { ...body, loose: [{ ...cloth, interval: { start: 0, end: 1.5 } }, parted, rope] } : body)),
    };
    const reader = follow(motion, on(1, "spot"), on(1, "patch"));
    for (const [index, [, rest]] of SITES.slice(0, 2).entries()) {
      near(reader.read({ second: 1.5, side: "left" })[index]!.at.position, rest, 1e-6);
      near(reader.read({ second: 1.5 })[index]!.at.position, rest, 1e-6);
      near(reader.read({ second: 2.1 })[index]!.at.position, AutoMovieGeometryVector3.add(rest, { x: 0, y: 0, z: -0.6 }), 1e-6);
      near(reader.read({ second: 2.1 })[index]!.velocity.linear, { x: 0, y: 0, z: -1 }, 1e-6);
      near(turnOf(UPRIGHT, reader.read({ second: 2.1 })[index]!.at.rotation), NONE, 1e-4);
    }
  });

  test("a lamp follows the middle of a plank that is driven past it", (): void => {
    const base: IAutoMovieStagedMotion = carryMotion(1, [EXCAVATOR_RIG, GROUND_RIG, GROUND_RIG, GROUND_RIG]);
    const interval = { start: 0, end: 10 };
    const curve = (kind: "place" | "attitude", rows: readonly (readonly number[])[]): IAutoMovieStagedCurve => ({
      kind, width: rows.length as 3 | 4, times: Float64Array.of(0, 10), coefficients: Float64Array.from(rows.flat()),
    });
    const still = (value: number): readonly number[] => [value, 0, 0, 0];
    const [machine, plank] = base.bodies as readonly [IAutoMovieStagedMotion["bodies"][number], IAutoMovieStagedMotion["bodies"][number]];
    const motion: IAutoMovieStagedMotion = {
      ...base, interval, relations: [{ ...base.relations[0]!, interval }], events: [], instants: [], orders: [{ interval, bodies: Int32Array.of(0, 1) }],
      curves: [curve("place", [[-5, 1, 0, 0], still(0), still(0)]), curve("attitude", [still(0), still(0), still(0), still(1)]), curve("place", [still(0), still(0.5), still(0)])],
      bodies: [machine, plank].map((body, number) => ({
        ...body, exists: [interval], coordinates: body.coordinates.map(() => -1), still: new Float64Array(body.still.length),
        placements: number ? [{ type: "held", interval, place: 2, attitude: 1, relation: 0, body: 0, link: machine.rig.links.length - 1 }] : [{ type: "free", interval, place: 0, attitude: 1 }],
      })),
    };
    const middle: IAutoMovieFrameReference = { type: "between", members: [1, -1].map((side) => ({ frame: beside(on(1, "top"), { x: 0, y: 0, z: 2 * side }), weight: 1 })) };
    const { x, y, z } = follow(motion, middle).read({ second: 5 })[0]!.at.position;
    const lamp: IAutoMovieFrameReference = beside({ type: "world" }, { x, y, z: z - 4 });
    const reader = follow(motion, { type: "aimed", from: lamp, axis: { x: 0, y: 0, z: 1 }, toward: middle }, middle);
    for (let index: number = 0; index < 200; ++index) {
      const second: number = index / 20;
      const [head, target] = reader.read({ second });
      assert.ok(head && target);
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(target.at.position, head.at.position);
      near(AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(head.at.rotation, { x: 0, y: 0, z: 1 }), AutoMovieGeometryVector3.length(way)), way, 1e-9);
      const along: number = second - 5;
      near(head.velocity.angular, { x: 0, y: 4 / (16 + along * along) / AutoMovieGeometryQuaternion.DEG2RAD, z: 0 }, 1e-9);
    }
  });

  test("seconds in any order, in one batch and from two readers give the same bits", (): void => {
    const motion: IAutoMovieStagedMotion = drapeBody(banner(3), 1, (place) => ({ place, speed: NONE }), 0);
    const frames: readonly IAutoMovieFrameReference[] = [on(1, "spot"), on(3), on(3), { type: "aimed", from: on(0), axis: { x: 1, y: 0, z: 0 }, toward: on(1, "patch") }];
    const requests = Array.from({ length: 40 }, (_, index) => ({ second: ((index * 23) % 41) / 13, side: index % 3 ? ("right" as const) : ("left" as const) }));
    const [ahead, back] = [follow(motion, ...frames), follow(motion, ...frames)];
    const first = requests.map((request) => ahead.read(request));
    assert.deepEqual([...requests].reverse().map((request) => back.read(request)).reverse(), first);
    assert.deepEqual(ahead.batch(requests), first);
    first.forEach((read) => assert.deepEqual(read[1], read[2]));
    assert.deepEqual([ahead.read({ second: -4 }), ahead.read({ second: 9 })], [ahead.read({ second: 0 }), ahead.read({ second: 3, side: "left" })]);
    assert.deepEqual(follow(motion).read({ second: 1 }), []);
  });

  test("an unknown site is named and has no place", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    const answer = AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames: [{ type: "body", body: "excavator", frame: "no-site" }, { type: "body", body: "excavator" }] });
    assert.ok(refuseStaged(answer)[0]?.reason.includes("no-site"));
    assert.deepEqual(answer.value?.read({ second: 1 }), [null, ...follow(motion, { type: "body", body: "excavator" }).read({ second: 1 })]);
  });

  test("what a motion cannot answer is told at the field that asks for it, all together", (): void => {
    const base: IAutoMovieStagedMotion = carryMotion();
    const motion: IAutoMovieStagedMotion = {
      ...base, instants: [...base.instants, ...[0.5, 1].map((second, pass) => ({ statement: { path: ["walk", "lift"], passes: [pass] }, second }))],
    };
    const faults = (...frames: readonly IAutoMovieFrameReference[]): readonly string[] =>
      refuseStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames })).map(({ kind, segments }) => `${kind} ${segments.join(".")}`);
    const twice = AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames: [on(9), on(9), on(0)] });
    assert.deepEqual(refuseStaged(twice).map(({ segments }) => segments.join(".")), ["frames.0.body", "frames.1.body"]);
    assert.deepEqual(twice.value?.read({ second: 1 }), [null, null, ...follow(motion, on(0)).read({ second: 1 })]);
    const at = (moment: IAutoMovieInstantReference): readonly string[] => faults({ type: "held", frame: on(0), at: moment });
    assert.deepEqual(faults({ type: "base", frame: { type: "body", body: "body-0" } }), ["unsupported frames.0"]);
    assert.deepEqual(faults({ type: "base", frame: { type: "body", body: "body-0" }, without: ["holds"] }), ["unsupported frames.0"]);
    assert.deepEqual(at({ type: "instant", id: "never" }), ["reference frames.0.at.id"]);
    assert.deepEqual(at({ type: "instant", id: "nowhere" }), ["reference frames.0.at.id"]);
    assert.deepEqual(at({ type: "instant", id: "start", offset: -0.1 }), ["range frames.0.at"]);
    assert.deepEqual(at({ type: "edge", statement: "holds", side: "end" }), ["reference frames.0.at.statement"]);
    assert.deepEqual(at({ type: "instant", id: "lift" }), ["reference frames.0.at.id"]);
    assert.deepEqual(at({ type: "instant", id: "lift", pass: 2 }), ["reference frames.0.at.id"]);
    assert.deepEqual(at({ type: "instant", id: "lift", pass: -3 }), ["reference frames.0.at.id"]);
    assert.deepEqual(at({ type: "instant", id: "lift", later: 1 }), ["unsupported frames.0.at.later"]);
    assert.deepEqual(at({ type: "between", from: { type: "instant", id: "start" }, to: { type: "instant", id: "start" }, share: 2 }), ["range frames.0.at.share"]);
    const by = { position: NONE, rotation: UPRIGHT };
    assert.deepEqual(faults({ type: "offset", from: on(0), by, shift: { y: { type: "range", coordinate: { body: "body-0", of: "slew" }, share: 0.5 } } }), ["missing frames.0.shift.y.coordinate"]);
    assert.deepEqual(faults({ type: "offset", from: on(0), by, shift: { y: { type: "range", coordinate: { body: "body-9", of: "slew" }, share: 0.5 } } }), ["reference frames.0.shift.y.coordinate.body"]);
    assert.deepEqual(faults({ type: "offset", from: on(0), by, scatter: { seed: 1, distance: NONE, angle: NONE } }), ["unsupported frames.0.scatter"]);
    assert.deepEqual(faults(on(0), on(9), { type: "between", members: [{ frame: on(8), weight: 1 }, { frame: on(0, "tail"), weight: 1 }] }), [
      "reference frames.1.body", "reference frames.2.members.0.frame.body", "reference frames.2.members.1.frame.frame",
    ]);
    // What cannot be read is left out, and the rest of the frame is followed.
    const read = (frame: IAutoMovieFrameReference) => AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 1e-3, frames: [frame] }).value!.read({ second: 0.7 })[0];
    const plain = read({ type: "offset", from: on(0), by, shift: { x: 0.3 } });
    assert.ok(plain);
    assert.deepEqual(read({ type: "offset", from: on(0), by, shift: { x: 0.3, y: { type: "range", coordinate: { body: "body-0", of: "slew" }, share: 0.5 } } }), plain);
    assert.deepEqual(read({ type: "offset", from: on(0), by, shift: { x: 0.3 }, scatter: { seed: 1, distance: NONE, angle: NONE } }), plain);
    const held = (moment: IAutoMovieInstantReference) => read({ type: "held", frame: on(0), at: moment });
    assert.deepEqual(held({ type: "instant", id: "start", offset: -0.1 }), held({ type: "instant", id: "start" }));
    assert.equal(held({ type: "instant", id: "never" }), null);
  });

  test("unasked bodies perform zero rig reads and playback performs zero preparation reads from first read", (): void => {
    const base: IAutoMovieStagedMotion = carryMotion();
    let unaskedReads = 0;
    const watchedBodies = base.bodies.map((b, i) => i === 2
      ? { ...b, get rig() { ++unaskedReads; return b.rig; } }
      : b);
    const motion: IAutoMovieStagedMotion = { ...base, bodies: watchedBodies };
    const reader = follow(motion, on(0));
    const readsAfterPrepare = unaskedReads;
    const first = reader.read({ second: 0.25 });
    const batch = reader.batch([{ second: 0.25 }, { second: 0.75 }]);
    assert.equal(unaskedReads, readsAfterPrepare);
    assert.deepEqual(batch[0], first);
    assert.deepEqual(reader.read({ second: 0.25 }), first);
  });
});
