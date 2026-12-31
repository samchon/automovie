import type {
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieRigCoupling,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { layModelTables } from "./layModelTables";
import { modelDrivers } from "./modelDrivers";
import { suppliedModel } from "./suppliedModel";

describe("modelDrivers and MODEL_CONTENTS follower edges", () => {
  test("preserves statedRig follower edges in drivenParts across 8 and 16 sibling followers", () => {
    for (const followers of [8, 16]) {
      const partIds: string[] = [
        "base",
        "leader_part",
        "other_part",
        ...Array.from({ length: followers }, (_, i) => `echo_part_${i}`),
      ];
      const scene: IAutoMovieModel = {
        id: `lamp-${followers}`,
        name: `lamp-${followers}`,
        origin: "generated",
        body: null,
        asset: null,
        parts: partIds.map((id) => ({
          id,
          name: id,
          material: null,
          attachedBone: null,
          geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
          transform: identity(),
        })),
        materials: [],
        images: [],
        affordances: [],
      };
      const makeJoint = (id: string, part: string): IAutoMovieModelProducts.IJoint => ({
        id,
        parent: null,
        kind: "hinge",
        rest: identity(),
        parts: [part],
        axes: [{ channel: "angle", direction: { x: 0, y: 1, z: 0 }, unit: "deg", home: 0, range: [-90, 90] }],
      });
      const joints: IAutoMovieModelProducts["joints"] = [
        makeJoint("lift", "leader_part"),
        makeJoint("other", "other_part"),
        ...Array.from({ length: followers }, (_, i) => makeJoint(`echo_${i}`, `echo_part_${i}`)),
      ];
      const couplingsFor = (leader: string): readonly IAutoMovieRigCoupling[] =>
        Array.from({ length: followers }, (_, i) => ({
          type: "table" as const,
          id: `link_${i}`,
          leader: { of: leader },
          follower: { of: `echo_${i}` },
          rows: [
            { leader: 0, follower: 0 },
            { leader: 30, follower: 15 },
            { leader: 70, follower: 35 },
          ],
        }));

      const base = suppliedModel(scene);
      const coupled = layModelTables(base, {
        joints,
        statedRig: { couplings: couplingsFor("lift") },
      });
      const uncoupled = layModelTables(base, { joints });

      const coupledDriven = modelDrivers(MODEL_CONTENTS.drivenParts(coupled));
      const uncoupledDriven = modelDrivers(MODEL_CONTENTS.drivenParts(uncoupled));

      // Leader drives its own part plus all sibling followers in drawing order.
      assert.deepEqual(coupledDriven.lift, [
        "leader_part",
        ...Array.from({ length: followers }, (_, i) => `echo_part_${i}`),
      ]);
      // Uncoupled control drives only its own part.
      assert.deepEqual(uncoupledDriven.lift, ["leader_part"]);
      assert.deepEqual(coupledDriven.other, ["other_part"]);

      // Positive control: retargeting the coupling to "other" moves all follower edges to "other".
      const retargeted = layModelTables(base, {
        joints,
        statedRig: { couplings: couplingsFor("other") },
      });
      const retargetedDriven = modelDrivers(MODEL_CONTENTS.drivenParts(retargeted));
      assert.deepEqual(retargetedDriven.lift, ["leader_part"]);
      assert.deepEqual(retargetedDriven.other, [
        "other_part",
        ...Array.from({ length: followers }, (_, i) => `echo_part_${i}`),
      ]);
    }
  });

  test("projects repeating, one-way, push and channel-mediated statedRig pose couplings into drivenParts", () => {
    const partIds: readonly string[] = ["lead_p", "rep_p", "pos_p", "push_p", "chan_p", "gated_p"];
    const scene: IAutoMovieModel = {
      id: "pose-graph",
      name: "pose-graph",
      origin: "generated",
      body: null,
      asset: null,
      parts: partIds.map((id) => ({
        id,
        name: id,
        material: null,
        attachedBone: null,
        geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        transform: identity(),
      })),
      materials: [],
      images: [],
      affordances: [],
    };
    const makeJoint = (id: string, part: string): IAutoMovieModelProducts.IJoint => ({
      id,
      parent: null,
      kind: "slider",
      rest: identity(),
      parts: [part],
      axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m", home: 0, range: [-10, 10] }],
    });
    const joints: IAutoMovieModelProducts["joints"] = [
      makeJoint("lead", "lead_p"),
      makeJoint("rep", "rep_p"),
      makeJoint("pos", "pos_p"),
      makeJoint("push", "push_p"),
      makeJoint("chan_out", "chan_p"),
      makeJoint("gated", "gated_p"),
    ];
    const statedRig: IAutoMovieModelProducts.IStatedRig = {
      channels: [{ id: "mid_ch", unit: "m", rest: 0, range: null }],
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
          type: "sum",
          id: "c_push",
          range: { least: 0, most: 10 },
          terms: [
            { coordinate: { of: "push" }, factor: 1 },
            { coordinate: { of: "lead" }, factor: -1 },
          ],
        },
        {
          type: "table",
          id: "c_to_ch",
          leader: { of: "lead" },
          follower: { of: "mid_ch" },
          rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }],
        },
        {
          type: "table",
          id: "c_from_ch",
          leader: { of: "mid_ch" },
          follower: { of: "chan_out" },
          rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 2 }],
        },
        // Rig-only conditional coupling (`while`) must stay excluded from pose graph.
        {
          type: "table",
          id: "c_while",
          leader: { of: "lead" },
          follower: { of: "gated" },
          while: [{ coordinate: { of: "mid_ch" }, range: { least: 0, most: 1 } }],
          rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }],
        },
      ],
    };
    const record = layModelTables(suppliedModel(scene), { joints, statedRig });
    const driven = modelDrivers(MODEL_CONTENTS.drivenParts(record));
    assert.deepEqual(driven.lead, ["lead_p", "rep_p", "pos_p", "push_p", "chan_p"]);
    assert.deepEqual(driven.rep, ["rep_p"]);
    assert.deepEqual(driven.gated, ["gated_p"]);

    // Mutually driven repeating tables form a directed cycle and must throw matching modelState.ts.
    const cyclicCouplings: readonly IAutoMovieRigCoupling[] = [
      {
        type: "table",
        id: "ab",
        leader: { of: "a" },
        follower: { of: "b" },
        repeats: true,
        rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }],
      },
      {
        type: "table",
        id: "ba",
        leader: { of: "b" },
        follower: { of: "a" },
        repeats: true,
        rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }],
      },
    ];
    const cyclicRecord = layModelTables(suppliedModel(scene), {
      joints: [
        { id: "a", parent: null, kind: "slider", rest: identity(), parts: ["lead_p"], axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m", home: 0, range: [0, 1] }] },
        { id: "b", parent: null, kind: "slider", rest: identity(), parts: ["rep_p"], axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m", home: 0, range: [0, 1] }] },
      ],
      statedRig: { couplings: cyclicCouplings },
    });
    assert.throws(() => modelDrivers(MODEL_CONTENTS.drivenParts(cyclicRecord)), /Cyclic/u);
  });

  test("single-joint modelDrivers computes only the requested closure on N=8 and N=16 chains", () => {
    for (const count of [8, 16]) {
      const parts = Array.from({ length: count }, (_, i) => ({
        id: `p_${i}`,
        name: `p_${i}`,
        material: null,
        attachedBone: null,
        geometry: { type: "primitive" as const, shape: { type: "box" as const, width: 0.1, height: 0.1, depth: 0.1 } },
        transform: identity(),
      }));
      const scene: IAutoMovieModel = {
        id: `chain_${count}`,
        name: `chain_${count}`,
        origin: "generated",
        body: null,
        asset: null,
        parts,
        materials: [],
        images: [],
        affordances: [],
      };
      const joints: IAutoMovieModelProducts.IJoint[] = Array.from({ length: count }, (_, i) => ({
        id: `j_${i}`,
        parent: i === 0 ? null : `j_${i - 1}`,
        kind: "hinge",
        rest: identity(),
        parts: [`p_${i}`],
        axes: [{ channel: "angle", direction: { x: 0, y: 1, z: 0 }, unit: "deg", home: 0, range: [0, 90] }],
      }));
      const record = layModelTables(suppliedModel(scene), { joints, statedRig: null });
      const drive = MODEL_CONTENTS.drivenParts(record);
      const leafId: string = `j_${count - 1}`;
      const all = modelDrivers(drive);
      const leafOnly = modelDrivers(drive, leafId);
      assert.deepEqual(Object.keys(leafOnly), [leafId]);
      assert.deepEqual(leafOnly[leafId], all[leafId]);
      assert.deepEqual(leafOnly[leafId], [`p_${count - 1}`]);
      // Full table builds N*(N+1)/2 output part IDs; single-joint leaf closure builds 1.
      const totalAllIds: number = Object.values(all).reduce((s, arr) => s + arr.length, 0);
      assert.equal(totalAllIds, (count * (count + 1)) / 2);
      // Root positive control still returns all N parts in original order.
      const rootOnly = modelDrivers(drive, "j_0");
      assert.deepEqual(rootOnly.j_0, all.j_0);
    }
  });
});
