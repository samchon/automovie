import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelState } from "./modelState";

test("modelState avoids formatting diagnostic strings on in-range checks and resolves deep chains", (): void => {
  let channelReads: number = 0;
  const joints: Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[] = Array.from(
    { length: 10 },
    (_, i) => ({
      id: `j${i}`,
      axes: [
        {
          get channel(): string {
            ++channelReads;
            return "slide";
          },
          direction: { x: 1, y: 0, z: 0 },
          unit: "m" as const,
          range: [-1, 1] as readonly [number, number],
        },
      ],
    }),
  );
  const read = modelState({ joints });
  for (let k: number = 0; k < 40; ++k) {
    const out = read({ j0: [k / 40 - 0.5] });
    assert.equal(out.j0![0], k / 40 - 0.5);
  }
  // Old check() allocated `Coordinate outside travel on ${id}.${axis.channel}` on every in-range axis.
  assert.equal(channelReads, 0, `expected 0 channel reads on in-range states, got ${channelReads}`);

  // Out-of-range coordinates still report the exact reason once.
  const reasons: string[] = [];
  read({ j0: [2] }, (_segments, reason) => {
    reasons.push(reason);
  });
  assert.deepEqual(reasons, ["Coordinate outside travel on j0.slide"]);
});

test("modelState topologically orders deep chains and reports cycles cleanly", (): void => {
  const depth: number = 200;
  const joints = Array.from({ length: depth }, (_, i) => ({
    id: `j${i}`,
    axes: [{ channel: "c", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }],
  }));
  const laws = Array.from({ length: depth - 1 }, (_, i) => ({
    id: `j${i + 1}`,
    reversible: true,
    terms: [{ type: "ratio" as const, id: `j${i}`, ratio: 1 }],
  }));
  const read = modelState({ joints, laws });
  const state = read({ j0: [0.25] });
  assert.equal(state[`j${depth - 1}`]![0], 0.25);

  const cyclic = [
    { id: "j0", reversible: false, terms: [{ type: "ratio" as const, id: "j2", ratio: 1 }] },
    { id: "j1", reversible: false, terms: [{ type: "ratio" as const, id: "j0", ratio: 1 }] },
    { id: "j2", reversible: false, terms: [{ type: "ratio" as const, id: "j1", ratio: 1 }] },
  ];
  assert.throws(
    () => modelState({ joints: joints.slice(0, 3), laws: cyclic }),
    /Cyclic transmission through/,
  );
});

test("modelState evaluates repeating and one-way stated couplings accurately", (): void => {
  const joints = [
    { id: "lead", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "rep", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "pos", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "neg", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
  ];
  const statedRig: IAutoMovieModelProducts.IStatedRig = {
    couplings: [
      {
        type: "table",
        id: "c_rep",
        leader: { of: "lead" },
        follower: { of: "rep" },
        repeats: true,
        rows: [{ leader: 0, follower: 0 }, { leader: 0.5, follower: 1 }, { leader: 1, follower: 0 }],
      },
      {
        type: "table",
        id: "c_pos",
        leader: { of: "lead" },
        follower: { of: "pos" },
        oneWay: { toward: "greater" },
        rows: [{ leader: -1, follower: -2 }, { leader: 1, follower: 2 }],
      },
      {
        type: "table",
        id: "c_neg",
        leader: { of: "lead" },
        follower: { of: "neg" },
        oneWay: { toward: "smaller" },
        rows: [{ leader: -1, follower: -2 }, { leader: 1, follower: 2 }],
      },
    ],
  };
  const read = modelState({ joints, statedRig });
  const wrapped = read({ lead: [1.5] }, () => {});
  assert.ok(Math.abs(wrapped.rep![0]! - 1) <= 1e-12);
  assert.equal(wrapped.pos![0], 2);
  assert.equal(wrapped.neg![0], 0);
  const low = read({ lead: [-0.5] });
  assert.equal(low.pos![0], 0);
  assert.equal(low.neg![0], -1);
});
