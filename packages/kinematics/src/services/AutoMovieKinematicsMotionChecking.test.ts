import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieStagedBody,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
import { drapeBody } from "../internal/test/drapeBody";
import { drawFollowers } from "../internal/test/drawFollowers";
import { drawRig } from "../internal/test/drawRig";
import { refuseStaged } from "../internal/test/refuseStaged";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { createReachRig } from "../internal/test/trial/createReachRig";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionChecking } from "./AutoMovieKinematicsMotionChecking";

/** Use the same four placements with their holding relation present for the full run. */
function carried(...args: Parameters<typeof carryMotion>): IAutoMovieStagedMotion {
  const motion = carryMotion(...args);
  return {
    ...motion,
    relations: motion.relations.map((relation) => ({ ...relation, interval: motion.interval })),
    events: motion.events.map((event) => ({ ...event, second: motion.interval.start })),
  };
}

describe("The form of a motion", (): void => {
  const check = (motion: IAutoMovieStagedMotion): IAutoMovieStagingResult<IAutoMovieStagedMotion> => AutoMovieKinematicsMotionChecking.check({ motion });
  const faults = (motion: IAutoMovieStagedMotion): readonly string[] =>
    refuseStaged(check(motion)).map((error) => `${error.kind} ${error.segments.join(".")}`);
  const change = (motion: IAutoMovieStagedMotion, number: number, body: Partial<IAutoMovieStagedBody>): IAutoMovieStagedMotion => ({
    ...motion, bodies: motion.bodies.map((one, index) => (index === number ? { ...one, ...body } : one)),
  });

  test("a written motion is whole", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 2));
      assert.equal(acceptStaged(check(motion)), motion);
    }
  });

  test("bodies that hold each other in a row are whole, also in a motion without length", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    assert.equal(acceptStaged(check(motion)), motion);
    const machine: IAutoMovieStagedMotion = carried(4, [drawRig(Array.from({ length: 80 }, (_, link) => link - 1)), GROUND_RIG, GROUND_RIG, GROUND_RIG]);
    assert.deepEqual(machine.bodies.map(({ rig }) => rig.links.length), [80, 1, 1, 1]);
    assert.equal(acceptStaged(check(machine)), machine);
    const interval = { start: 1.5, end: 1.5 };
    const still: IAutoMovieStagedMotion = {
      ...motion, interval, relations: motion.relations.map((one) => ({ ...one, interval })), events: [], instants: [],
      orders: motion.orders.map((one) => ({ ...one, interval })),
      bodies: motion.bodies.map((one) => ({
        ...one, exists: [interval],
        placements: one.placements.filter((placement) => placement.interval.start <= 1.5 && placement.interval.end > 1.5).map((placement) => ({ ...placement, interval })),
      })),
    };
    assert.equal(acceptStaged(check(still)), still);
    const empty: IAutoMovieStagedMotion = { ...motion, bodies: [], relations: [], events: [], curves: [], orders: [{ interval: motion.interval, bodies: new Int32Array(0) }] };
    assert.equal(acceptStaged(check(empty)), empty);
  });

  test("the relation must cover the entire held placement, including either edge", (): void => {
    const short = carryMotion();
    // The middle body is held only during [1, 2]. The two others use
    // the same relation all the way from 0 to 3.
    const missing = ["damaged bodies.1.placements.0.relation", "damaged bodies.3.placements.0.relation"];
    for (const interval of [short.relations[0]!.interval, { start: 0.5, end: 3 }, { start: 0, end: 2.5 }])
      assert.deepEqual(faults({ ...short, relations: [{ ...short.relations[0]!, interval }] }), missing);
    const exact = carried();
    assert.equal(acceptStaged(check(exact)), exact);
  });

  test("a stored start has every joint and a unit rotation before the first placement", (): void => {
    const base = carried();
    const values = base.bodies[1]!.still.slice();
    const root = TRIAL_ORIGIN;
    const valid = change(base, 1, { start: { root, values } });
    assert.equal(acceptStaged(check(valid)), valid);
    for (const w of [0, 1 + 1.1e-6]) {
      const start = { root: { ...root, rotation: { ...root.rotation, w } }, values: values.slice(1) };
      assert.deepEqual(faults(change(base, 1, { start })), [
        "damaged bodies.1.start.values", "damaged bodies.1.start.root.rotation",
      ]);
    }
  });

  test("only an existing closed loop can open, once and in time order", (): void => {
    const arm: IAutoMovieRig = {
      ...createReachRig("arm", ["y", "y"], 1, 0),
      couplings: [{ type: "loop", id: "tied", a: "tip", b: "root", hold: { x: { type: "open" }, turnY: { type: "open" } } }],
    };
    const base = carried(1, [arm, drawFollowers(), GROUND_RIG, GROUND_RIG]);
    for (const second of [0, 1.5, 3]) {
      const motion = change(base, 0, { opened: [{ coupling: 0, second }] });
      assert.equal(acceptStaged(check(motion)), motion);
    }
    for (const coupling of [-2, 0.5, 1])
      assert.deepEqual(faults(change(base, 0, { opened: [{ coupling, second: 1 }] })), ["damaged bodies.0.opened.0.coupling"]);
    assert.deepEqual(faults(change(base, 1, { opened: [{ coupling: 0, second: 1 }] })), ["damaged bodies.1.opened.0.coupling"]);
    for (const second of [-0.5, 3.5])
      assert.deepEqual(faults(change(base, 0, { opened: [{ coupling: 0, second }] })), ["damaged bodies.0.opened.0.second"]);
    assert.deepEqual(faults(change(base, 0, { opened: [{ coupling: 0, second: 2 }, { coupling: 0, second: 1 }] })), [
      "damaged bodies.0.opened.1.coupling", "damaged bodies.0.opened.1.second",
    ]);
  });

  test("each number that points nowhere is found at its place, alone", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const [, one, two] = motion.bodies as readonly IAutoMovieStagedBody[];
    const relation = motion.relations[0]!;
    const placement = one!.placements[0]!;
    assert.ok(placement.type === "held");
    for (const wrong of [-2, 0.5, 1e6]) {
      const place = (name: "place" | "attitude" | "relation" | "body" | "link"): readonly string[] =>
        faults(change(motion, 1, { placements: [{ ...placement, [name]: wrong }] }));
      for (const name of ["place", "attitude", "relation", "body", "link"] as const)
        assert.deepEqual(place(name), [`damaged bodies.1.placements.0.${name}`]);
      assert.deepEqual(faults({ ...motion, relations: [{ ...relation, lead: wrong }] }), ["damaged relations.0.lead"]);
      for (const name of ["body", "link", "site"] as const)
        assert.deepEqual(faults({ ...motion, relations: [{ ...relation, b: { ...relation.b, [name]: wrong } as typeof relation.b }] }), [`damaged relations.0.b.${name}`]);
      assert.deepEqual(faults({ ...motion, events: motion.events.map((event) => ({ ...event, relation: wrong })) }), ["damaged events.0.relation"]);
      assert.deepEqual(faults(change(motion, 2, { rig: { ...two!.rig, sites: two!.rig.sites.map((site, index) => (index ? site : { ...site, link: wrong })) } })), ["damaged bodies.2.rig.sites.0.link"]);
      assert.deepEqual(faults(change(motion, 2, { rig: { ...two!.rig, links: two!.rig.links.map((link, index) => (index === 3 ? { ...link, parent: wrong } : link)) } })), ["damaged bodies.2.rig.links.3.parent"]);
    }
    assert.deepEqual(faults(change(motion, 1, { placements: [{ ...placement, body: 1 }] })), ["damaged bodies.1.placements.0.body"]);
    assert.deepEqual(faults(change(motion, 1, { coordinates: one!.coordinates.map((curve, index) => (index ? curve : placement.place)) })), ["damaged bodies.1.coordinates.0"]);
    assert.deepEqual(faults({ ...motion, events: motion.events.map((event) => ({ ...event, bodies: Int32Array.of(4) })) }), ["damaged events.0.bodies.0"]);
  });

  test("each array that is cut or grown is found", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const curve = motion.curves[0]!;
    const first = (one: Partial<typeof curve>): readonly string[] => faults({ ...motion, curves: [{ ...curve, ...one }, ...motion.curves.slice(1)] });
    assert.deepEqual(first({ coefficients: curve.coefficients.slice(1) }), ["damaged curves.0.coefficients"]);
    assert.deepEqual(first({ coefficients: Float64Array.of(...curve.coefficients, 0) }), ["damaged curves.0.coefficients"]);
    assert.deepEqual(first({ times: curve.times.slice(1) }), ["damaged curves.0.coefficients"]);
    assert.deepEqual(first({ times: Float64Array.from(curve.times).reverse() }), ["damaged curves.0.times.1"]);
    assert.deepEqual(first({ width: 4 }), ["damaged curves.0.width"]);
    const { coordinates, still, placements } = motion.bodies[1]!;
    assert.deepEqual(faults(change(motion, 1, { coordinates: coordinates.slice(1) })), ["damaged bodies.1.coordinates"]);
    assert.deepEqual(faults(change(motion, 1, { still: Float64Array.of(...still, 0) })), ["damaged bodies.1.still"]);
    assert.deepEqual(faults(change(motion, 1, { placements: [] })), ["damaged bodies.1.placements.0"]);
    assert.deepEqual(faults(change(motion, 1, { placements: [...placements, ...placements] })), ["damaged bodies.1.placements.1"]);
    assert.deepEqual(faults({ ...motion, orders: [] }), ["damaged orders.0"]);
  });

  test("a quaternion that loses its length is found at both ends and in the middle of a piece", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const number: number = motion.curves.findIndex((one) => one.kind === "attitude");
    const attitude = (end: number, middle: number): IAutoMovieStagedMotion => {
      const curve = { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 1), coefficients: new Float64Array(16) };
      curve.coefficients.set([1, 4 * middle - 3 - end, 2 + 2 * end - 4 * middle, 0]);
      return { ...motion, curves: motion.curves.map((one, index) => (index === number ? curve : one)) };
    };
    for (const [end, middle] of [[1, 1], [1, 0.51], [1 + 0.9e-6, 1]] as const) assert.ok(check(attitude(end, middle)).success);
    for (const [end, middle] of [[1.001, 1], [1, 0.49], [1 + 1.1e-6, 1]] as const)
      assert.deepEqual(faults(attitude(end, middle)), [`damaged curves.${number}.coefficients.0`]);
  });

  test("a knot inside a cubic may leave the unit sphere as far as the chord between the next unit knots, and no knot else", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const number: number = motion.curves.findIndex((one) => one.kind === "attitude");
    // From rest to rest over an angle of 1 in the four numbers, which passes the middle of the chord at half of the time.
    const angle: number = 1;
    const way: readonly number[] = [AutoMovieGeometryMath.sin(angle), 0, 0, AutoMovieGeometryMath.cos(angle) - 1];
    const cut = (scale: number, pieces: number = 2): IAutoMovieStagedMotion => {
      const coefficients: Float64Array = Float64Array.of(
        ...way.flatMap((d, c) => [c === 3 ? 1 : 0, 0, 3 * d, -2 * d]),
        ...way.flatMap((d, c) => {
          // What the knot is shorter is gained again up to the end, which keeps its length.
          const middle: number = (c === 3 ? 1 : 0) + d / 2;
          return [scale * middle, 1.5 * d + 2 * (1 - scale) * middle, 0, -2 * d];
        }),
      );
      const curve = { kind: "attitude" as const, width: 4 as const, times: Float64Array.of(0, 0.5, 1).slice(0, pieces + 1), coefficients: coefficients.slice(0, 16 * pieces) };
      return { ...motion, curves: motion.curves.map((one, index) => (index === number ? curve : one)) };
    };
    assert.ok(check(cut(1)).success);
    // The knot has the length cos(angle / 2). Shorter than that it is none of the cubic.
    const [error] = refuseStaged(check(cut(1 - 1e-5)));
    assert.deepEqual([error?.kind, error?.segments], ["damaged", ["curves", number, "coefficients", 16]]);
    assert.ok(Math.abs(Number(error?.value) - (1 - 1e-5) * AutoMovieGeometryMath.cos(angle / 2)) < 1e-12);
    // A curve that ends there has no knot behind it that tells how far it may be.
    assert.deepEqual(faults(cut(1, 1)), [`damaged curves.${number}.coefficients.0`]);
  });

  test("a body outside its time, a gap, an overlap and a wrong order are found", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const [first, second, third] = motion.bodies[2]!.placements;
    const shift = (start: number): readonly string[] => faults(change(motion, 2, { placements: [first!, { ...second!, interval: { start, end: 2 } }, third!] }));
    assert.deepEqual(shift(1.1), ["damaged bodies.2.placements.1"]);
    assert.deepEqual(shift(0.9), ["damaged bodies.2.placements.1"]);
    assert.deepEqual(faults(change(motion, 0, { exists: [{ start: 0, end: 4 }] })), ["damaged bodies.0.exists.0"]);
    const late: IAutoMovieStagedMotion = change(motion, 0, {
      exists: [{ start: 1, end: 3 }], placements: motion.bodies[0]!.placements.map((one) => ({ ...one, interval: { start: 1, end: 3 } })),
    });
    assert.deepEqual(faults(late), ["damaged bodies.1.placements.0.body"]);
    const orders = (...bodies: readonly number[]): readonly string[] => faults({ ...motion, orders: [{ interval: motion.interval, bodies: Int32Array.from(bodies) }] });
    assert.deepEqual(orders(1, 0, 2, 3), ["damaged orders.0.bodies.0"]);
    assert.deepEqual(orders(0, 1, 2), ["damaged orders.0.bodies"]);
    assert.deepEqual(orders(0, 1, 2, 2), ["damaged orders.0.bodies.3"]);
    // A body that comes later or goes earlier needs an order of its own for that time.
    const brief = (start: number, end: number, cuts: readonly number[]): IAutoMovieStagedMotion => ({
      ...change(motion, 3, { exists: [{ start, end }], placements: motion.bodies[3]!.placements.map((one) => ({ ...one, interval: { start, end } })) }),
      orders: cuts.slice(1).map((until, index) => ({ interval: { start: cuts[index]!, end: until }, bodies: cuts[index]! >= start && until <= end ? Int32Array.of(0, 1, 2, 3) : Int32Array.of(0, 1, 2) })),
    });
    for (const [start, end, cuts] of [[1, 2, [0, 1, 2, 3]], [0, 2, [0, 2, 3]], [1, 3, [0, 1, 1.5, 3]]] as const) {
      assert.ok(check(brief(start, end, cuts)).success);
      const whole: IAutoMovieStagedMotion = { ...brief(start, end, cuts), orders: motion.orders };
      assert.deepEqual(faults(whole), ["damaged orders.0.interval"]);
    }
    assert.deepEqual(faults(change(motion, 3, { id: "body-0" })), ["damaged bodies.3.id"]);
    assert.deepEqual(faults({ ...motion, instants: [{ ...motion.instants[0]!, second: 3.1 }] }), ["damaged instants.0.second"]);
    assert.deepEqual(faults({ ...motion, events: [1, 0.5].map((at) => ({ ...motion.events[0]!, second: at })) }), ["damaged events.1.second"]);
  });

  test("faults of several bodies come together, in the order of the motion", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const broken: IAutoMovieStagedMotion = change(change({ ...motion, instants: [{ ...motion.instants[0]!, second: -1 }] }, 3, { still: Float64Array.of(1) }), 1, { coordinates: new Int32Array(0) });
    assert.deepEqual(faults(broken), ["damaged bodies.1.coordinates", "damaged bodies.3.still", "damaged instants.0.second"]);
  });

  test("a piece and its repeats must stay representable throughout playback", () => {
    const motion = carried();
    const curve = motion.curves[0]!;
    const first = (change: Partial<typeof curve>) =>
      faults({ ...motion, curves: [{ ...curve, ...change }, ...motion.curves.slice(1)] });
    const huge = Number.MAX_VALUE;
    for (const sign of [-1, 1]) {
      const times = Float64Array.of(-huge, huge, huge);
      assert.deepEqual(first({ times }), ["damaged curves.0.times.1"]);
      const coefficients = curve.coefficients.slice();
      coefficients[3] = sign * huge;
      assert.deepEqual(first({ coefficients }), ["damaged curves.0.coefficients.3"]);
      const repeats = { count: 3, rise: Float64Array.of(0, sign * huge, 0) };
      assert.deepEqual(first({ repeats }), ["damaged curves.0.repeats.rise.1"]);
    }
    const repeats = { count: 4, rise: new Float64Array(3) };
    assert.deepEqual(first({
      times: Float64Array.of(0, huge / 4, huge / 2),
      coefficients: new Float64Array(curve.coefficients.length), repeats,
    }), ["damaged curves.0.repeats.count"]);
  });

  test("a curve that repeats is whole, and each fault of its passes is found", (): void => {
    const motion: IAutoMovieStagedMotion = carried();
    const repeat = (number: number, count: number, rise: Float64Array): IAutoMovieStagedMotion => ({
      ...motion, curves: motion.curves.map((one, index) => (index === number ? { ...one, repeats: { count, rise } } : one)),
    });
    const attitude: number = motion.curves.findIndex((one) => one.kind === "attitude");
    for (const [number, rise] of [[0, Float64Array.of(1, 0, -2)], [attitude, new Float64Array(4)]] as const) {
      const again: IAutoMovieStagedMotion = repeat(number, 30, rise);
      assert.equal(acceptStaged(check(again)), again);
    }
    const last = repeat(0, Number.MAX_SAFE_INTEGER, new Float64Array(3));
    assert.equal(acceptStaged(check(last)), last);
    // Validate the stored count alone. Never try to enumerate these passes.
    for (const count of [1, 0, -2, 2.5, Number.MAX_SAFE_INTEGER + 1, 0x80_0000_0000_0000]) assert.deepEqual(faults(repeat(0, count, new Float64Array(3))), ["damaged curves.0.repeats.count"]);
    for (const length of [0, 2, 4]) assert.deepEqual(faults(repeat(0, 2, new Float64Array(length))), ["damaged curves.0.repeats.rise"]);
    assert.deepEqual(faults(repeat(attitude, 2, Float64Array.of(0, 0, 0.1, 0))), [`damaged curves.${attitude}.repeats.rise.2`]);
  });

  test("stored states of loose parts are whole, also behind a cut, and each fault of them is found", (): void => {
    const base: IAutoMovieStagedMotion = carried(1, [CLOTHED_RIG, GROUND_RIG, GROUND_RIG, GROUND_RIG]);
    const still = drapeBody(base, 0, (place) => ({ place, speed: { x: 0, y: 0, z: 0 } }), 1);
    assert.equal(acceptStaged(check(still)), still);
    const [cloth, rope] = still.bodies[0]!.loose as readonly [IAutoMovieStagedLoose, IAutoMovieStagedLoose];
    const put = (...loose: readonly IAutoMovieStagedLoose[]): IAutoMovieStagedMotion => change(base, 0, { loose });
    // The cloth is cut twice: point 5 is new between two others, and point 6 between three.
    const cut = (points: number, start: number, end: number, origins: readonly number[], weights: readonly number[], cells: readonly number[] | null): IAutoMovieStagedLoose => ({
      ...cloth, interval: { start, end }, step: 1, points, places: new Float32Array(6 * points), speeds: new Float32Array(6 * points),
      from: { points: Uint32Array.from(origins), weights: Float64Array.from(weights) }, ...(cells ? { cells: Uint32Array.from(cells) } : {}),
    });
    const same = (count: number): readonly number[] => Array.from({ length: count }, (_, point) => [point, point, point]).flat();
    const own = (count: number): readonly number[] => Array.from({ length: count }, () => [1, 0, 0]).flat();
    const first: IAutoMovieStagedLoose = { ...cloth, interval: { start: 0, end: 1 } };
    const second: IAutoMovieStagedLoose = cut(6, 1, 2, [...same(5), 0, 1, 1], [...own(5), 0.5, 0.5, 0], [0, 5, 4, 5, 1, 4]);
    const third: IAutoMovieStagedLoose = cut(7, 2, 3, [...same(6), 0, 5, 4], [...own(6), 0.2, 0.3, 0.5], [6, 5, 4]);
    assert.ok(check(put(first, second, third, rope)).success);
    assert.ok(check(put(rope, first, second, third)).success);

    const wrong = (one: Partial<IAutoMovieStagedLoose>): readonly string[] => faults(put({ ...cloth, ...one }, rope));
    const at = (...path: readonly (string | number)[]): readonly string[] => [`damaged bodies.0.loose.${path.join(".")}`];
    for (const part of [2, -1, 0.5]) assert.deepEqual(wrong({ part }), at(0, "part"));
    for (const link of [2, -2, 0.5]) assert.deepEqual(wrong({ link }), at(0, "link"));
    for (const points of [0, 1.5, -5, 4]) assert.deepEqual(wrong({ points }), at(0, "points"));
    assert.deepEqual(wrong({ places: cloth.places.slice(1) }), at(0, "places"));
    assert.deepEqual(wrong({ places: new Float32Array(0) }), at(0, "places"));
    assert.deepEqual(wrong({ speeds: cloth.speeds.slice(15) }), at(0, "speeds"));
    for (const step of [0, -0.25, 0.249]) assert.deepEqual(wrong({ step }), at(0, "step"));
    assert.deepEqual(wrong({ cells: Uint32Array.of(0, 1, 5) }), at(0, "cells", 2));
    assert.deepEqual(wrong({ cells: Uint32Array.of(0, 1, 4, 0) }), at(0, "cells"));
    assert.deepEqual(faults(put(cloth)), ["damaged bodies.0.loose"]);
    assert.deepEqual(faults(put({ ...cloth, interval: { start: 0, end: 2.5 } }, rope)), ["damaged bodies.0.loose"]);
    assert.deepEqual(faults(put({ ...cloth, interval: { start: 0.5, end: 3 } }, rope)), at(0, "interval"));
    assert.deepEqual(faults(put(first, { ...second, interval: { start: 1.1, end: 2 } }, third, rope)), at(1, "interval"));

    const origins = (points: ArrayLike<number>, weights: ArrayLike<number>): readonly string[] =>
      faults(put(first, { ...second, from: { points: Uint32Array.from(points), weights: Float64Array.from(weights) } }, third, rope));
    const { points, weights } = second.from!;
    assert.deepEqual(origins(points.slice(3), weights), at(1, "from", "points"));
    assert.deepEqual(origins(points, weights.slice(1)), at(1, "from", "weights"));
    assert.deepEqual(origins([...same(5), 5, 1, 1], weights), at(1, "from", "points", 15));
    for (const weight of [0.6, -0.5]) assert.deepEqual(origins(points, [...own(5), weight, 0.5, 0]), at(1, "from", "weights", 15));

    // A block may name four origins for each point, as one inside a tetrahedron needs.
    const four: readonly number[] = Array.from({ length: 5 }, (_, point) => [point, point, point, point]).flat();
    const whole: readonly number[] = Array.from({ length: 5 }, () => [1, 0, 0, 0]).flat();
    const inside = (last: readonly number[], shares: readonly number[]): IAutoMovieStagedMotion =>
      put(first, { ...second, from: { points: Uint32Array.from([...four, ...last]), weights: Float64Array.from([...whole, ...shares]) } }, third, rope);
    assert.ok(check(inside([0, 1, 2, 3], [0.1, 0.2, 0.3, 0.4])).success);
    assert.deepEqual(faults(inside([0, 1, 2, 5], [0.1, 0.2, 0.3, 0.4])), at(1, "from", "points", 23));
    assert.deepEqual(faults(inside([0, 1, 2, 3], [0.1, 0.2, 0.3, 0.5])), at(1, "from", "weights", 20));
    assert.deepEqual(faults(inside([0, 1, 2, 3], [0.3, 0.3, 0.4])), at(1, "from", "weights"));

    // A block that takes the cells of a cut before it can name only points that it has.
    assert.deepEqual(faults(put(first, second, cut(5, 2, 3, same(5), own(5), null), rope)), at(2, "points"));
  });

  test("a part that is cut or points at nothing is damaged", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 2));
    const faulty: readonly IAutoMovieStagedMotion[] = [
      { ...motion, curves: motion.curves.map((curve) => ({ ...curve, coefficients: curve.coefficients.slice(0, -1) })) },
      { ...motion, curves: motion.curves.slice(0, -1) },
      { ...motion, orders: motion.orders.map((order) => ({ ...order, bodies: Int32Array.of(9) })) },
    ];
    for (const fault of faulty) assert.equal(refuseStaged(check(fault))[0]?.kind, "damaged");
  });

  test("broken motions skip checkOrders, repeats.count validates in O(1), and check preserves edit/restore identity", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 2));
    let orderReads = 0;
    const brokenOrders: IAutoMovieStagedMotion = {
      ...motion,
      bodies: motion.bodies.map((b, i) => (i === 0 ? { ...b, placements: [] } : b)),
      get orders() {
        ++orderReads;
        return motion.orders;
      },
    };
    assert.equal(check(brokenOrders).success, false);
    assert.equal(orderReads, 0);

    // Repeating curve validation is O(1) independent of repeats.count (2 vs 1e9).
    const measureCurveReads = (count: number): number => {
      let reads = 0;
      const baseCurve = motion.curves[0]!;
      const repeated: IAutoMovieStagedMotion = {
        ...motion,
        curves: motion.curves.map((c, i) => (i !== 0 ? c : {
          ...baseCurve,
          repeats: { count, rise: new Float64Array(baseCurve.width) },
          get coefficients() {
            ++reads;
            return baseCurve.coefficients;
          },
        })),
      };
      assert.equal(acceptStaged(check(repeated)), repeated);
      return reads;
    };
    assert.equal(measureCurveReads(2), measureCurveReads(1_000_000_000));

    // Edit and restore parity returns exact input identity on clean motion.
    const damaged: IAutoMovieStagedMotion = { ...motion, curves: motion.curves.slice(0, -1) };
    assert.equal(check(damaged).success, false);
    assert.equal(acceptStaged(check(motion)), motion);
  });
});
