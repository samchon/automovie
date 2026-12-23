import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionChecking } from "./AutoMovieKinematicsMotionChecking";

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
    const motion: IAutoMovieStagedMotion = carryMotion();
    assert.equal(acceptStaged(check(motion)), motion);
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

  test("each number that points nowhere is found at its place, alone", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
    const [, one, two] = motion.bodies as readonly IAutoMovieStagedBody[];
    const relation = motion.relations[0]!;
    const placement = one!.placements[0]!;
    assert.ok(placement.type === "held");
    for (const wrong of [-2, 0.5, 1e6]) {
      const place = (name: "place" | "attitude" | "relation" | "body" | "link"): readonly string[] =>
        faults(change(motion, 1, { placements: [{ ...placement, [name]: wrong }] }));
      for (const name of ["place", "attitude", "relation", "body", "link"] as const)
        assert.deepEqual(place(name), [`damaged bodies.1.placements.0.${name}`]);
      for (const name of ["lead", "point", "force", "moment"] as const)
        assert.deepEqual(faults({ ...motion, relations: [{ ...relation, [name]: wrong }] }), [`damaged relations.0.${name}`]);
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
    const motion: IAutoMovieStagedMotion = carryMotion();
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
    const motion: IAutoMovieStagedMotion = carryMotion();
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

  test("a body outside its time, a gap, an overlap and a wrong order are found", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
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
    assert.deepEqual(faults(change(motion, 3, { id: "body-0" })), ["damaged bodies.3.id"]);
    assert.deepEqual(faults({ ...motion, instants: [{ ...motion.instants[0]!, second: 3.1 }] }), ["damaged instants.0.second"]);
    assert.deepEqual(faults({ ...motion, events: [1, 0.5].map((at) => ({ ...motion.events[0]!, second: at })) }), ["damaged events.1.second"]);
  });

  test("faults of several bodies come together, in the order of the motion", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
    const broken: IAutoMovieStagedMotion = change(change({ ...motion, instants: [{ ...motion.instants[0]!, second: -1 }] }, 3, { still: Float64Array.of(1) }), 1, { coordinates: new Int32Array(0) });
    assert.deepEqual(faults(broken), ["damaged bodies.1.coordinates", "damaged bodies.3.still", "damaged instants.0.second"]);
  });

  test("a curve that repeats is refused as not read yet", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
    const curves = motion.curves.map((one, index) => (index ? one : { ...one, repeats: { count: 2, rise: new Float64Array(one.width) } }));
    assert.deepEqual(faults({ ...motion, curves }), ["unsupported curves.0.repeats"]);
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
});
