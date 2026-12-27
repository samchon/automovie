import type { IAutoMovieRig, IAutoMovieRigCoupling, IAutoMovieRigFreedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFollowerOrder } from "./IFollowerOrder";
import type { INumberedRig } from "./INumberedRig";
import { findRigNumber } from "./findRigNumber";
import { numberRig } from "./numberRig";
import { prepareFollowerOrder } from "./prepareFollowerOrder";
import { prepareRigNumbers } from "./prepareRigNumbers";
import { roomInSums } from "./roomInSums";
import { settleRigValues } from "./settleRigValues";

const LEVEL = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Wheels beside each other on one frame. A wheel and its joint have one id. */
function wheelsOf(
  wheels: Readonly<Record<string, Partial<IAutoMovieRigFreedom>>>,
  couplings: readonly IAutoMovieRigCoupling[],
): INumberedRig {
  return numberRig({
    type: "rig", id: "drive", couplings,
    links: ["frame", ...Object.keys(wheels)].map((id) => ({ id, mass: null, solids: [] })),
    joints: Object.entries(wheels).map(([id, more]) => ({
      id, parent: "frame", child: id, frame: LEVEL,
      motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0, ...more }] },
    })),
  } satisfies IAutoMovieRig);
}

const follows = (id: string, leader: string, factor: number): IAutoMovieRigCoupling => ({
  type: "table", id: `${id}#follows`, leader: { of: leader }, follower: { of: id },
  rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: 360 * factor }], repeats: true,
});

const turnOf = (rig: INumberedRig, values: Float64Array, of: string): number =>
  values[findRigNumber(rig.coordinates, { of })]!;

describe("settleRigValues", (): void => {
  test("settles a long chain of leaders alike from whichever end it is stated", (): void => {
    const count: number = 5000;
    const ids: readonly string[] = Array.from({ length: count }, (_, i) => `wheel-${i}`);
    const wheels = Object.fromEntries(ids.map((id) => [id, {}]));
    // Each wheel turns against the one before it, as geared wheels do.
    const chain: readonly IAutoMovieRigCoupling[] = ids.slice(1).map((id, i) => follows(id, ids[i]!, -1));
    for (const couplings of [chain, [...chain].reverse()]) {
      const rig: INumberedRig = wheelsOf(wheels, couplings);
      const numberOf = prepareRigNumbers(rig.coordinates);
      const values: Float64Array = settleRigValues(rig, { values: [{ coordinate: { of: ids[0]! }, value: 30 }] }, numberOf);
      ids.forEach((id, i): void => assert.ok(Math.abs(values[numberOf({ of: id })]! - (i % 2 ? -30 : 30)) < 1e-6));
    }
  });

  test("the poses of one movement order the couplings once, and a pose that states others again", (): void => {
    const rig: INumberedRig = wheelsOf({ crank: {}, gate: {}, flap: {} }, [follows("flap", "gate", 2), follows("gate", "crank", 0.5)]);
    const numberOf = prepareRigNumbers(rig.coordinates);
    let types: number = 0;
    const counted: INumberedRig = {
      ...rig, couplings: rig.couplings.map((law) => ({ ...law, get type() { ++types; return law.type; } }) as typeof law),
    };
    const orderOf = prepareFollowerOrder(counted);
    const orders = (...stated: readonly number[]): readonly [answer: IFollowerOrder, read: number] => {
      const before: number = types;
      return [orderOf(new Set(stated)), types - before];
    };
    const [crank, gate]: readonly number[] = ["crank", "gate"].map((of) => numberOf({ of }));
    const [first, read] = orders(crank!, gate!);
    assert.deepEqual([first.order, first.cyclic, read > 0], [[0], false, true]);
    assert.deepEqual(orders(gate!, crank!), [first, 0]);
    // The gate follows the crank now, and the flap behind it.
    const [second, again] = orders(crank!);
    assert.deepEqual([second.order, again > 0], [[1, 0], true]);
  });

  test("a coordinate that another one takes back gives as much as brings the sum to its bound", (): void => {
    const [wide, blink]: readonly [number, number] = [80, 0.25];
    const rig: INumberedRig = wheelsOf({ wide: {}, blink: {} }, [{
      type: "sum", id: "shared", range: { least: 0, most: 30 },
      terms: [{ coordinate: { of: "wide" }, factor: 1 }, { coordinate: { of: "wide" }, factor: -1, times: { of: "blink" } }],
    }]);
    const values: Float64Array = settleRigValues(rig, { values: [{ coordinate: { of: "wide" }, value: wide }, { coordinate: { of: "blink" }, value: blink }] });
    // Three quarters of it count, so 40 of them make 30.
    assert.deepEqual([turnOf(rig, values, "wide"), turnOf(rig, values, "blink")], [40, blink]);
    const number: number = findRigNumber(rig.coordinates, { of: "wide" });
    assert.deepEqual(roomInSums(rig, number, values), { least: 0, most: 40 });
    // Of a width of 40 the blink has to take back a quarter to keep 30, and it can take all of it.
    assert.deepEqual(roomInSums(rig, findRigNumber(rig.coordinates, { of: "blink" }), values), { least: blink, most: 1 });
  });

  test("reads the range of a follower behind what narrows it", (): void => {
    const rig: INumberedRig = wheelsOf(
      {
        crank: {}, gate: {},
        flap: { rangeBy: { coordinate: { of: "gate" }, rows: [{ at: 0, least: 0, most: 0 }, { at: 90, least: 0, most: 45 }] } },
      },
      [follows("flap", "crank", 1), follows("gate", "crank", 0.5)],
    );
    const values: Float64Array = settleRigValues(rig, { values: [{ coordinate: { of: "crank" }, value: 60 }] });
    // At 30 degrees the gate leaves a third of the way to the flap, which asks for all of it.
    assert.deepEqual(["crank", "gate", "flap"].map((id) => Math.round(1e9 * turnOf(rig, values, id)) / 1e9), [60, 30, 15]);
  });
});
