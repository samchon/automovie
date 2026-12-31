import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieJointNaming } from "../../motion/IAutoMovieJointNaming";
import type { IAutoMovieJointRig } from "../../motion/IAutoMovieJointRig";
import { claimJoints } from "./claimJoints";

type ChainJoint =
  | "base"
  | "mid1"
  | "mid2"
  | "mid3"
  | "neck"
  | "tip"
  | "aux"
  | "leftMount"
  | "leftArm"
  | "rightMount"
  | "rightArm";

/** A body as [name, parent name, expected joint]. */
type Rig = readonly (readonly [string, string | null, ChainJoint])[];

function canonicalKey(name: string): string {
  return name.toLowerCase().replace(/[\s_.:-]+/gu, ".");
}

function table(
  name: string,
  entries: readonly (readonly [string, ChainJoint])[],
  complete?: boolean,
): IAutoMovieJointNaming<ChainJoint> {
  const map: Map<string, ChainJoint> = new Map(
    entries.map(([raw, joint]): [string, ChainJoint] => [canonicalKey(raw), joint]),
  );
  return {
    name,
    ...(complete === undefined ? {} : { complete }),
    jointOf: (_raw: string, canonical: string): ChainJoint | undefined => map.get(canonical),
  };
}

/** Caller-declared multi-convention rig with no Exchange-owned subject tables. */
const CALLER_RIG: IAutoMovieJointRig<ChainJoint> = {
  parents: {
    base: null,
    mid1: "base",
    mid2: "mid1",
    mid3: "mid2",
    neck: "mid3",
    tip: "neck",
    aux: "tip",
    leftMount: "mid3",
    leftArm: "leftMount",
    rightMount: "mid3",
    rightArm: "rightMount",
  },
  main: new Set<ChainJoint>(["base", "mid1", "tip", "leftArm", "rightArm"]),
  canonicalize: canonicalKey,
  namings: [
    table("Alpha", [
      ["seg", "base"],
      ["seg.001", "mid1"],
      ["seg.002", "mid2"],
      ["seg.003", "mid3"],
      ["seg.004", "neck"],
      ["seg.006", "tip"],
      ["aux", "aux"],
      ["mount.l", "leftMount"],
      ["arm.l", "leftArm"],
      ["mount.r", "rightMount"],
      ["arm.r", "rightArm"],
    ]),
    table("Beta", [
      ["B_Base", "base"],
      ["B_Mid1", "mid1"],
      ["B_Mid2", "mid2"],
      ["B_Mid3", "mid3"],
      ["B_Neck", "neck"],
      ["B_Tip", "tip"],
      ["B_Aux", "aux"],
      ["B_L_Mount", "leftMount"],
      ["B_L_Arm", "leftArm"],
      ["B_R_Mount", "rightMount"],
      ["B_R_Arm", "rightArm"],
    ]),
    table("Gamma", [
      ["g:Base", "base"],
      ["g:Pelvis", "base"],
      ["g:Seg", "mid1"],
      ["g:Mid2", "mid2"],
      ["g:Mid3", "mid3"],
      ["g:Neck", "neck"],
      ["g:Tip", "tip"],
      ["g:Aux", "aux"],
      ["g:LeftMount", "leftMount"],
      ["g:LeftArm", "leftArm"],
      ["g:RightMount", "rightMount"],
      ["g:RightArm", "rightArm"],
    ]),
    table(
      "StrictComplete",
      [
        ["strict_base", "base"],
        ["strict_mid1", "mid1"],
        ["strict_tip", "tip"],
        ["strict_left_arm", "leftArm"],
        ["strict_right_arm", "rightArm"],
      ],
      true,
    ),
  ],
};

function claim(rig: readonly (readonly [string, string | null, ...unknown[]])[]): Map<ChainJoint, number[]> {
  const names: string[] = rig.map(([name]): string => name);
  return claimJoints(
    names,
    rig.map(([, parent]): number | undefined => (parent === null ? undefined : names.indexOf(parent))),
    CALLER_RIG,
  );
}

const RIGS: Record<string, Rig> = {
  Alpha: [
    ["seg", null, "base"],
    ["seg.001", "seg", "mid1"],
    ["seg.002", "seg.001", "mid2"],
    ["seg.003", "seg.002", "mid3"],
    ["seg.004", "seg.003", "neck"],
    ["seg.006", "seg.004", "tip"],
    ["mount.L", "seg.003", "leftMount"],
    ["arm.L", "mount.L", "leftArm"],
    ["mount.R", "seg.003", "rightMount"],
    ["arm.R", "mount.R", "rightArm"],
  ],
  Beta: [
    ["B_Base", null, "base"],
    ["B_Mid1", "B_Base", "mid1"],
    ["B_Mid2", "B_Mid1", "mid2"],
    ["B_Mid3", "B_Mid2", "mid3"],
    ["B_Neck", "B_Mid3", "neck"],
    ["B_Tip", "B_Neck", "tip"],
    ["B_L_Mount", "B_Mid3", "leftMount"],
    ["B_L_Arm", "B_L_Mount", "leftArm"],
    ["B_R_Mount", "B_Mid3", "rightMount"],
    ["B_R_Arm", "B_R_Mount", "rightArm"],
  ],
  Gamma: [
    ["g:Base", null, "base"],
    ["g:Seg", "g:Base", "mid1"],
    ["g:Mid2", "g:Seg", "mid2"],
    ["g:Mid3", "g:Mid2", "mid3"],
    ["g:Neck", "g:Mid3", "neck"],
    ["g:Tip", "g:Neck", "tip"],
    ["g:LeftMount", "g:Mid3", "leftMount"],
    ["g:LeftArm", "g:LeftMount", "leftArm"],
    ["g:RightMount", "g:Mid3", "rightMount"],
    ["g:RightArm", "g:RightMount", "rightArm"],
  ],
};

describe("claimJoints", (): void => {
  for (const [convention, rig] of Object.entries(RIGS))
    test(`reads every joint of caller convention ${convention}`, (): void => {
      const claims: Map<ChainJoint, number[]> = claim(rig);
      for (const [place, [name, , joint]] of rig.entries())
        assert.deepEqual(claims.get(joint), [place], name);
      assert.equal(claims.size, rig.length);
    });

  test("lists every claimant of one slot in node order", (): void => {
    assert.deepEqual(
      [...claim([["g:Base", null], ["g:Seg", "g:Base"], ["g:Pelvis", null]])],
      [["base", [0, 2]], ["mid1", [1]]],
    );
  });

  test("a misplaced optional joint costs its convention no main point", (): void => {
    // Alpha names base `seg` and mid1 `seg.001` (two main joints in order).
    // Even with optional `aux` placed between them, Alpha keeps both main points.
    assert.deepEqual(
      [...claim([["seg", null], ["aux", "seg"], ["seg.001", "aux"]])],
      [["base", [0]], ["aux", [1]], ["mid1", [2]]],
    );
  });

  test("reads a part of a body that has no main joint", (): void => {
    assert.deepEqual(
      [...claim([["B_Mid2", null], ["B_Neck", "B_Mid2"], ["B_L_Mount", "B_Mid2"]])],
      [["mid2", [0]], ["neck", [1]], ["leftMount", [2]]],
    );
    assert.deepEqual(
      [...claim([["B_Mid2", null], ["B_Tip", "B_Mid2"]])],
      [["mid2", [0]], ["tip", [1]]],
    );
  });

  test("skips a complete convention when a main joint is missing and matches when all are present", (): void => {
    assert.equal(
      claim([["strict_base", null], ["strict_mid1", "strict_base"], ["strict_tip", "strict_mid1"]]).size,
      0,
    );
    assert.deepEqual(
      [
        ...claim([
          ["strict_base", null],
          ["strict_mid1", "strict_base"],
          ["strict_tip", "strict_mid1"],
          ["strict_left_arm", "strict_mid1"],
          ["strict_right_arm", "strict_mid1"],
        ]),
      ],
      [
        ["base", [0]],
        ["mid1", [1]],
        ["tip", [2]],
        ["leftArm", [3]],
        ["rightArm", [4]],
      ],
    );
  });

  test("reads any body by its own conventions, whatever their order", (): void => {
    const names: string[] = ["withers", "T3", "cannon"];
    const farm: Record<string, string> = { withers: "withers", cannon: "cannon" };
    const clinic: Record<string, string> = { withers: "back", T3: "withers", cannon: "cannon" };
    for (const tables of [[farm, clinic], [clinic, farm]]) {
      const horse: IAutoMovieJointRig = {
        parents: { back: null, withers: "back", cannon: "withers" },
        main: new Set(["cannon"]),
        namings: tables.map((entries: Record<string, string>): IAutoMovieJointRig["namings"][number] => ({
          name: "table",
          jointOf: (name: string): string | undefined => entries[name],
        })),
      };
      // The clinic places three joints and the farm two.
      assert.deepEqual([...claimJoints(names, [undefined, 0, 1], horse)], [["back", [0]], ["withers", [1]], ["cannon", [2]]]);
      // Without T3 both place two, and disagree about the first node.
      assert.deepEqual([...claimJoints(["withers", "x", "cannon"], [undefined, 0, 1], horse)], [["cannon", [2]]]);
    }
  });

  test("scores distinct joints rather than distinct input spellings", (): void => {
    const rig: IAutoMovieJointRig<"A" | "B"> = {
      parents: { A: null, B: null },
      main: new Set<"A" | "B">(["A", "B"]),
      namings: [
        {
          name: "duplicate-A",
          jointOf: (name: string): "A" | "B" | undefined =>
            name === "n0" || name === "n1" ? "A" : undefined,
        },
        {
          name: "distinct-AB",
          jointOf: (name: string): "A" | "B" | undefined =>
            name === "n0" ? "A" : name === "n1" ? "B" : undefined,
        },
      ],
    };
    // [A, A] scores 1 distinct joint; [A, B] scores 2 and wins without losing B.
    assert.deepEqual(
      [...claimJoints(["n0", "n1"], [undefined, undefined], rig)],
      [["A", [0]], ["B", [1]]],
    );
  });

  test("claims nothing for names no convention knows, null nodes, or cyclic parents", (): void => {
    assert.equal(claim([["lamp", null], ["shade", "lamp"]]).size, 0);
    assert.equal(claimJoints([null, null], [undefined, 0], CALLER_RIG).size, 0);

    // Explicit cycle policy: neither rig cycles nor node cycles ever score as valid roots.
    const selfCycleRig: IAutoMovieJointRig<"a" | "b"> = {
      parents: { a: "b", b: "a" },
      main: new Set<"a" | "b">(["a"]),
      namings: [{ name: "loop", jointOf: (name: string): "a" | "b" | undefined => (name === "a" ? "a" : undefined) }],
    };
    assert.deepEqual([...claimJoints(["x", "y", "a"], [1, 0, 1], selfCycleRig)], []);

    const absentCycleRig: IAutoMovieJointRig<"a" | "b"> = {
      parents: { a: "b", b: "b" },
      main: new Set<"a" | "b">(["a"]),
      namings: [{ name: "loop", jointOf: (name: string): "a" | "b" | undefined => (name === "a" ? "a" : undefined) }],
    };
    assert.deepEqual([...claimJoints(["x", "y", "a"], [undefined, 0, 1], absentCycleRig)], []);

    // Node cycle above a valid root joint is also rejected rather than treated as root.
    const validRootRig: IAutoMovieJointRig<"a"> = {
      parents: { a: null },
      main: new Set<"a">(["a"]),
      namings: [{ name: "root", jointOf: (name: string): "a" | undefined => (name === "a" ? "a" : undefined) }],
    };
    assert.deepEqual([...claimJoints(["x", "y", "a"], [1, 0, 1], validRootRig)], []);
  });
});
