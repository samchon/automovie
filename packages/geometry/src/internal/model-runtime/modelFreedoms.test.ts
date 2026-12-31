import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { modelFreedoms } from "./modelFreedoms";
import { statedPoseCouplings } from "./statedPoseCouplings";

const joint = (id: string, ...ranges: IAutoMovieModelProducts.IAxis["range"][]): IAutoMovieModelProducts.IJoint => ({
  id, parent: null, kind: ranges.length === 1 ? "hinge" : "ball", rest: identity(), parts: [],
  axes: ranges.map((range, i) => ({ channel: `${i}`, direction: { x: 0, y: 1, z: 0 }, unit: "deg", range })),
});

test("a joint leaves its axes with travel, and one that follows leaves none", (): void => {
  const joints = [joint("knob", null), joint("screw", [0, 90]), joint("stay", [0, 0]), joint("wrist", [-60, 60], [0, 0], [-10, 20])];
  assert.deepEqual(modelFreedoms(joints, [{ id: "screw" }]), { knob: 1, screw: 0, stay: 0, wrist: 2 });
});

test("only a coupling that always holds leads a joint, and counting reads no value of its table", (): void => {
  const joints = [
    ...["lead", "cam", "guarded", "falling", "level", "push", "tiny", "alike", "screw"].map((id) => joint(id, [0, 90])),
    joint("wrist", [0, 90], [0, 90]),
  ];
  const lead = { of: "lead" };
  const rising = [{ leader: 0, follower: 0 }, { leader: 90, follower: 45 }];
  const rig = (rows: number, count: { reads: number }): IAutoMovieModelProducts.IStatedRig => ({
    couplings: [
      { type: "table", id: "cam", leader: lead, follower: { of: "cam" }, rows: rising },
      {
        type: "table", id: "guarded", leader: lead, follower: { of: "guarded" }, rows: rising,
        while: [{ coordinate: lead, range: { least: 0, most: 10 } }],
      },
      { type: "table", id: "falling", leader: lead, follower: { of: "falling" }, rows: [...rising].reverse() },
      { type: "table", id: "level", leader: lead, follower: { of: "level" }, rows: [rising[0]!, ...rising] },
      { type: "table", id: "wrist", leader: lead, follower: { of: "wrist" }, rows: rising },
      { type: "table", id: "screw", leader: lead, follower: { of: "screw" }, rows: rising },
      {
        type: "sum", id: "push", range: { least: 0, most: 90 },
        terms: [{ coordinate: { of: "push" }, factor: 1 }, {
          coordinate: lead, factor: -1,
          table: { rows: Array.from({ length: rows }, (_, at) => ({
            at,
            get value(): number {
              ++count.reads;
              return at / 2;
            },
          })) },
        }],
      },
      {
        // The product of these factors rounds to zero, although their signs differ.
        type: "sum", id: "tiny", range: { least: 0, most: 90 },
        terms: [{ coordinate: { of: "tiny" }, factor: 1e-200 }, { coordinate: lead, factor: -1e-200 }],
      },
      {
        type: "sum", id: "alike", range: { least: 0, most: 90 },
        terms: [{ coordinate: { of: "alike" }, factor: 1 }, { coordinate: lead, factor: 1 }],
      },
    ],
  });
  const free = { lead: 1, cam: 0, guarded: 1, falling: 1, level: 1, push: 0, tiny: 0, alike: 1, screw: 0, wrist: 2 };
  for (const rows of [8, 16]) {
    const count = { reads: 0 };
    const whole: IAutoMovieModelProducts.IStatedRig = rig(rows, count);
    assert.deepEqual(modelFreedoms(joints, [{ id: "screw" }], whole), free);
    assert.equal(count.reads, 0);
    // The pose reads every row to build the table that the count leaves out.
    assert.deepEqual(statedPoseCouplings(joints, whole, new Set(["screw"])).map(({ id }) => id), ["cam", "push", "tiny"]);
    assert.equal(count.reads, rows);

    const less = { ...whole, couplings: whole.couplings!.filter(({ id }) => id !== "push") };
    assert.deepEqual(modelFreedoms(joints, [{ id: "screw" }], less), { ...free, push: 1 });
    assert.deepEqual(modelFreedoms(joints, [{ id: "screw" }], whole), free);
  }
});
