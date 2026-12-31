import type { IAutoMovieModelProducts, IAutoMovieRigCouplingSum } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform";
import { modelState } from "./modelState";
import { statedLaws } from "./statedLaws";
import { statedPoseCouplings } from "./statedPoseCouplings";

const PUSHED: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[] = ["lead", "tip"].map((id) => ({
  id, axes: [{ channel: "slide", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: null }],
}));

/** A coupling that keeps the sum of two terms from 0 to `most`. */
const summed = (
  most: number, tip: readonly [number, Table?], lead: readonly [number, Table?],
  names: readonly [string, string] = ["tip", "lead"],
): IAutoMovieRigCouplingSum => ({
  type: "sum", id: names[0], range: { least: 0, most },
  terms: [tip, lead].map(([factor, table], i) => ({
    coordinate: { of: names[i]! }, factor,
    ...(table && { table: { rows: table.map(([at, value]) => ({ at, value })) } }),
  })),
});
const pushed = (...sum: Parameters<typeof summed>): IAutoMovieModelProducts.IStatedRig => ({ couplings: [summed(...sum)] });

type Table = readonly (readonly [number, number])[];

/** The value of a term, by the statement of its table: linear between rows, level beyond them. */
function termOf([factor, table]: readonly [number, Table?], at: number): number {
  if (!table) return factor * at;
  const after: number = table.findIndex(([x]) => x >= at);
  if (after === 0) return factor * table[0]![1];
  if (after < 0) return factor * table.at(-1)![1];
  const [[x0, y0], [x1, y1]] = [table[after - 1]!, table[after]!];
  return factor * (y0 + ((y1 - y0) * (at - x0)) / (x1 - x0));
}

test("stated tables hold both endpoints within leader travel while inferred intervals stay strict", () => {
  const joints = ["lead", "tip"].map((id) => ({
    id, parent: null, kind: "slider" as const, rest: identity(), parts: [], axes: [{
      channel: "slide", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const,
      range: [-3, 3] as const,
    }],
  }));
  const rows = [{ leader: -1, follower: -2 }, { leader: 1, follower: 2 }];
  const statedRig = { couplings: [{
    id: "cam", type: "table", leader: { of: "lead" }, follower: { of: "tip" }, rows,
  }] } as const;
  const stated = modelState({ joints, statedRig });
  const published = modelState({ joints, statedRig, laws: statedLaws(joints, statedRig) });
  const inferred = modelState({ joints, laws: [{
    id: "tip", reversible: true, terms: [{ type: "table", id: "lead", table: rows }],
  }] });
  for (const sign of [-1, 1]) {
    const drive = { lead: [3 * sign] };
    const reasons: string[] = [];
    const report = (_: unknown, reason: string): void => { reasons.push(reason); };
    assert.equal(stated(drive, report).tip![0], 2 * sign);
    assert.equal(published(drive, report).tip![0], 2 * sign);
    assert.deepEqual(reasons, []);
    assert.equal(published({ tip: [sign] }, report).lead![0], 0.5 * sign);
    assert.deepEqual(reasons, []);
    published({ tip: [3 * sign] }, report);
    assert.deepEqual(reasons.splice(0), ["No transmission interval on lead"]);
    stated({ lead: [4 * sign] }, report);
    assert.deepEqual(reasons.splice(0), ["Coordinate outside travel on lead.slide"]);
    inferred(drive, report);
    assert.deepEqual(reasons.splice(0), ["No transmission interval on lead"]);
    assert.equal(inferred({ tip: [3 * sign] }, report).lead![0], sign);
    assert.deepEqual(reasons, ["No transmission interval on lead"]);
  }
});

test("a pushed follower may stand wherever the sum keeps its range, and nowhere else", () => {
  const rising: Table = [[0, 0], [1, 1], [2, 4], [3, 5]];
  const falling: Table = [[0, 5], [1, 4], [2, 1], [3, 0]];
  const led: Table = [[0, 0], [0.5, 4], [1, 1]];
  const cases: readonly (readonly [most: number, tip: readonly [number, Table?], lead: readonly [number, Table?]])[] = [
    [0.5, [1], [-1]], [0.5, [-2], [1]], [0.5, [2], [-1, led]], [2, [-1], [1, led]],
    [0.5, [1, rising], [-1, led]], [2, [1, rising], [-1, led]], [2, [-1, rising], [1, led]],
    [2, [1, falling], [-1, led]], [0.5, [-1, falling], [1, led]], [Infinity, [1, rising], [-1, led]],
  ];
  for (const [most, tip, lead] of cases) {
    const read = modelState({ joints: PUSHED, statedRig: pushed(most, tip, lead) });
    const count = { held: 0, refused: 0 };
    for (let l: number = 0; l <= 16; ++l)
      for (let t: number = -80; t <= 80; ++t) {
        // Every sum here is exact, and those out of range miss it by 1/16 or more.
        const [at, place] = [l / 16, t / 16];
        const sum: number = termOf(tip, place) + termOf(lead, at);
        const reasons: string[] = [];
        const state = read({ lead: [at], tip: [place] }, (_, reason) => { reasons.push(reason); });
        if (sum >= 0 && sum <= most) {
          ++count.held;
          assert.deepEqual([state.tip![0], reasons], [place, []], `${most} ${tip} ${lead} ${at} ${place}`);
          continue;
        }
        ++count.refused;
        assert.deepEqual(reasons, ["Drive lead instead of tip"], `${most} ${tip} ${lead} ${at} ${place}`);
        // The refused follower goes where its leader touches it.
        assert.ok(Math.abs(termOf(tip, state.tip![0]!) + termOf(lead, at)) <= 1e-12);
      }
    assert.ok(count.held > 0 && count.refused > 0, `${most} ${tip} ${lead}`);
  }
});

test("a push has a row wherever the table of its follower or of its leader bends", () => {
  const own: Table = [[0, 0], [1, 1], [2, 4]];
  const joints = PUSHED;
  const lawOf = (rig: IAutoMovieModelProducts.IStatedRig): ReturnType<typeof statedPoseCouplings> =>
    statedPoseCouplings(joints, rig, new Set());
  const push = { id: "tip", leader: "lead", reversible: false, push: true, ahead: "greater" };
  // What the leader gives rises as 4 y, so it passes the inner row of the follower at y = 1/4.
  const rig = pushed(1, [1, own], [-1, [[0, 0], [1, 4]]]);
  assert.deepEqual(lawOf(rig), [{
    ...push, moves: [0, 2],
    rows: [{ leader: 0, follower: 0 }, { leader: 0.25, follower: 1 }, { leader: 1, follower: 2 }],
    // One more than that starts at the inner row and reaches the last one at y = 3/4.
    far: { rows: [{ leader: 0, follower: 1 }, { leader: 0.75, follower: 2 }, { leader: 1, follower: 2 }] },
  }]);
  // Half way the sum is 0 where 1 + 3 (x - 1) = 2.
  const { tip } = modelState({ joints, statedRig: rig })({ lead: [0.5] });
  assert.ok(Math.abs(tip![0]! - 4 / 3) <= 1e-15);
  // The same way back, and without an upper end.
  assert.deepEqual(lawOf(pushed(Infinity, [1, own], [-1, [[0, 4], [1, 0]]])), [{
    ...push, moves: [0, 2],
    rows: [{ leader: 0, follower: 2 }, { leader: 0.75, follower: 1 }, { leader: 1, follower: 0 }],
  }]);
  // Without tables 2 x - y stays from 0 to 3.
  assert.deepEqual(lawOf(pushed(3, [2], [-1])), [{ ...push, ratio: 0.5, far: { ratio: 0.5, offset: 1.5 } }]);
});

test("a pushed follower needs its leader beside it, which may itself be pushed", () => {
  const joints = [...PUSHED, { ...PUSHED[1]!, id: "end" }];
  const read = modelState({ joints, statedRig: {
    couplings: [summed(1, [1], [-1]), summed(1, [1], [-1], ["end", "tip"])],
  } });
  assert.deepEqual(read({ lead: [1] }), { lead: [1], tip: [1], end: [1] });
  assert.deepEqual(read({ end: [2.5], tip: [1.75], lead: [1] }), { lead: [1], tip: [1.75], end: [2.5] });
  // The end stands 1.25 from its leader, and the sum ends at 1.
  assert.throws(() => read({ end: [3], tip: [1.75], lead: [1] }), /Drive tip instead of end/);
  assert.throws(() => read({ end: [2.5], lead: [1] }), /Drive tip instead of end/);
  assert.throws(() => read({ tip: [1] }), /Drive lead instead of tip/);
});
