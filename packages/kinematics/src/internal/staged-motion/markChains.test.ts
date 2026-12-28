import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameDerived, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { CLOTHED_RIG } from "../test/CLOTHED_RIG";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { carryMotion } from "../test/carryMotion";
import { drapeBody } from "../test/drapeBody";
import { drawRig } from "../test/drawRig";
import { markChains } from "./markChains";
import { prepareStagedMotion } from "./prepareStagedMotion";

const PLACE = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;

describe("What some frames need of a motion", (): void => {
  const fixed = (body: number, link: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link, site: -1, transform: PLACE });
  const derived = (rule: IAutoMovieResolvedFrameDerived["rule"], more: Partial<IAutoMovieResolvedFrameDerived>): IAutoMovieResolvedFrame => ({
    type: "derived", rule, of: [], bodies: new Int32Array(0), statements: new Int32Array(0), moment: -1, ...more,
  });
  const mass = (...bodies: readonly number[]): IAutoMovieResolvedFrame => derived({ type: "mass", bodies: [] }, { bodies: Int32Array.from(bodies) });
  const read = (motion: IAutoMovieStagedMotion, ...frames: readonly IAutoMovieResolvedFrame[]): readonly (readonly [number, readonly number[] | "mass"])[] =>
    [...markChains(motion, frames)].map(([body, want]: [number, AutoMovieKinematicsTreeSweep.IWant]) => [body, want.mass ? "mass" : [...want.links!].sort((a, b) => a - b)] as const)
      .sort(([a], [b]) => a - b);

  test("a frame on a link needs this link, and its body those that hold it", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
    const last = (body: number): number => motion.bodies[body]!.rig.links.length - 1;
    assert.deepEqual(read(motion, fixed(0, 2)), [[0, [0, 2]]]);
    assert.deepEqual(read(motion, fixed(1, 3)), [[0, [0, last(0)]], [1, [0, 3]]]);
    assert.deepEqual(read(motion, fixed(3, 0)), [[0, [0, last(0)]], [1, [0, last(1)]], [2, [0, last(2)]], [3, [0]]]);
    assert.deepEqual(read(motion, fixed(-1, -1)), []);
  });

  test.each([16, 32])("a whole mass skips enumerating its %i links and keeps the carrier sparse", (count) => {
    const chain = drawRig(Array.from({ length: count }, (_, link) => link - 1));
    const original = carryMotion(1, [chain, chain, GROUND_RIG, GROUND_RIG]);
    let reads = 0;
    const motion = {
      ...original,
      bodies: original.bodies.map((one) => ({
        ...one, rig: { ...one.rig, get links() { ++reads; return one.rig.links; } },
      })),
    };
    const wants = markChains(motion, [fixed(1, 2), mass(1), fixed(1, 4), mass(1)]);
    assert.deepEqual([...wants.keys()], [1, 0]);
    assert.deepEqual(wants.get(1), { mass: true });
    assert.deepEqual(wants.get(0)?.links, Int32Array.of(0, count - 1));
    assert.equal(reads, 0);
  });

  test("only the curves between a link and its root are read", (): void => {
    const chain = drawRig(Array.from({ length: 40 }, (_, link) => link - 1));
    const motion: IAutoMovieStagedMotion = carryMotion(1, [chain, GROUND_RIG, GROUND_RIG, GROUND_RIG]);
    const wants = markChains(motion, [fixed(0, 3)]);
    const { still, coordinates } = prepareStagedMotion(motion, [true, false, false, false], wants);
    const { coordinates: curves } = motion.bodies[0]!;
    assert.deepEqual([...coordinates[0]!].map((slot) => Number.isNaN(still[slot]!)), [...curves].map((curve, index) => index >= 3 && curve >= 0));
    assert.deepEqual(coordinates.slice(1), [null, null, null]);
  });

  test("what a frame is made from is needed, and what stays from another moment is not", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
    const between = derived({ type: "between", members: [] }, { of: [fixed(0, 1), fixed(0, 3)] });
    assert.deepEqual(read(motion, between), [[0, [0, 1, 3]]]);
    const held = derived({ type: "held", frame: { type: "world" }, at: { type: "instant", id: "start" } }, { of: [fixed(1, 1)], moment: 0 });
    assert.deepEqual(read(motion, derived({ type: "between", members: [] }, { of: [held, fixed(0, 1)] })), [[0, [0, 1]]]);
  });

  test("a common mass needs whole bodies and all that they carry at some second", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion();
    const relation = motion.relations[0]!;
    const carried = (lead: number, curves: IAutoMovieStagedMotion["curves"] = []): IAutoMovieStagedMotion => ({
      ...motion, curves: [...motion.curves, ...curves], relations: [{ ...relation, a: fixed(0, 1), b: fixed(1, 0), lead }],
    });
    const weighed = (one: IAutoMovieStagedMotion, body: number): readonly number[] => read(one, mass(body)).filter(([, want]) => want === "mass").map(([number]) => number);
    assert.deepEqual(weighed(motion, 0), [0]);
    assert.deepEqual(weighed(carried(-1), 0), [0, 1]);
    assert.deepEqual(weighed(carried(-1), 1), [1]);
    const own: number = motion.curves.length;
    const share = (...coefficients: readonly number[]) => ({ kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 3), coefficients: Float64Array.from(coefficients) });
    assert.deepEqual(weighed(carried(own, [share(0, 0, 0, 0)]), 0), [0]);
    // A lead that goes over makes each of both a carrier for a while.
    assert.deepEqual(weighed(carried(own, [share(0, 0.3, 0, 0)]), 0), [0, 1]);
    assert.deepEqual(weighed(carried(own, [share(0, 0.3, 0, 0)]), 1), [0, 1]);
  });

  test("a site on a loose part needs the root and the links in whose axes the part is stored", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(1, [CLOTHED_RIG, GROUND_RIG, GROUND_RIG, GROUND_RIG]);
    const loose: IAutoMovieResolvedFrame = { type: "loose", body: 0, site: 0, transform: PLACE };
    const still = (place: { readonly x: number; readonly y: number; readonly z: number }) => ({ place, speed: { x: 0, y: 0, z: 0 } });
    assert.deepEqual(read(drapeBody(motion, 0, still), loose), [[0, [0]]]);
    assert.deepEqual(read(drapeBody(motion, 0, still, 1), loose), [[0, [0, 1]]]);
  });
});
