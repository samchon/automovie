import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinPivot } from "./IHumanSkinPivot";
import { bindHumanBodySkin } from "./bindHumanBodySkin";
import { derivePelvisBranches } from "./derivePelvisBranches";

const still = { x: 0, y: 0, z: 0, w: 1 };
const none = { translation: { x: 0, y: 0, z: 0 }, rotation: still, scale: { x: 1, y: 1, z: 1 } };
const RINGS: number = 11;
const AROUND: number = 8;

/** The two tines of a fork, closed tubes of one metre along +X, half a metre apart. */
const TINES: readonly number[] = [0, 0.5];

describe("bindHumanBodySkin", (): void => {
  test("one bone draws the joints that it moves together, and each keeps skin of its own", (): void => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (const beside of TINES) {
      const base: number = positions.length / 3;
      for (let r: number = 0; r < RINGS; ++r)
        for (let k: number = 0; k < AROUND; ++k) {
          const angle: number = (2 * Math.PI * k) / AROUND;
          positions.push(r / (RINGS - 1), beside + 0.05 * AutoMovieGeometryMath.cos(angle), 0.05 * AutoMovieGeometryMath.sin(angle));
          if (r === 0) continue;
          const [a, b]: [number, number] = [base + AROUND * r + k, base + AROUND * r + ((k + 1) % AROUND)];
          indices.push(a - AROUND, b - AROUND, a, a, b - AROUND, b);
        }
      const [near, far]: [number, number] = [base + AROUND * RINGS, base + AROUND * RINGS + 1];
      positions.push(0, beside, 0, 1, beside, 0);
      for (let k: number = 0; k < AROUND; ++k) {
        const next: number = (k + 1) % AROUND;
        const last: number = base + AROUND * (RINGS - 1);
        indices.push(near, base + next, base + k, far, last + k, last + next);
      }
    }
    const count: number = positions.length / 3;
    const place = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });
    const pivots: readonly IHumanSkinPivot[] = TINES.map((beside, i) => ({
      bone: `tine${i}`, carrier: "tines", parent: "handle", path: [place(0.5, beside), place(0.7, beside), place(0.95, beside)],
    }));
    const { boneIndices, weights, pivots: followed } = bindHumanBodySkin({
      positions, indices, pivots,
      palette: ["handle", "tines"],
      jointPositions: new Map([["handle", [0.05, 0, 0]], ["tines", [0.5, 0, 0]]]),
      bones: [
        { bone: "handle", parent: null, rest: none, constraint: null },
        { bone: "tines", parent: "handle", rest: none, constraint: null },
      ],
      restBones: [["handle", 0.05], ["tines", 0.5]].map(([bone, x]) => ({
        bone: bone as string, localRotation: still, worldRotation: still, worldPosition: place(x as number, 0),
      })),
      jointAxes: {}, restFrames: {}, helpers: [], given: new Map(), ends: new Map(), held: new Map(),
      plates: new Int32Array(count).fill(-1),
    }, { lap: (): void => {} });
    const shares = (v: number): number[] => {
      const row: number[] = [0, 0];
      for (let k: number = 8 * v; k < 8 * v + 8; ++k) {
        assert.ok(boneIndices[k]! < 2);
        const pivot: number = followed[k]!;
        assert.equal(pivot >= 0, boneIndices[k] === 1);
        if (pivot >= 0) row[pivot] = row[pivot]! + weights[k]!;
      }
      return row;
    };
    // The ring next to the end of each tine follows its own joint, and not the other's.
    for (const tine of [0, 1])
      for (let k: number = 0; k < AROUND; ++k) {
        const row: number[] = shares(tine * (AROUND * RINGS + 2) + AROUND * (RINGS - 2) + k);
        assert.ok(row[tine]! > 0.95 && row[1 - tine]! < 0.01, `tine ${tine}: ${row.join(", ")}`);
      }
  });

  test("pelvic iliac branches stay strictly inside ray depth, mirror sagittally, and skip non-pelvis rigs", (): void => {
    const at = (bone: string, x: number, y: number, z: number) => ({
      bone, localRotation: still, worldRotation: still, worldPosition: { x, y, z },
    });
    assert.equal(derivePelvisBranches([at("handle", 0, 0, 0)], () => 0.2).size, 0);

    const rest = [
      at("hips", 0.06, 0.84, 0),
      at("spine", 0.06, 0.98, 0),
      at("leftUpperLeg", 0.06, 0.84, -0.08),
      at("rightUpperLeg", 0.06, 0.84, 0.08),
    ];
    // Tight 80 mm depth envelope proves every derived branch endpoint clamps strictly inside the skin.
    const tight = derivePelvisBranches(rest, () => 0.08).get("hips")!;
    assert.equal(tight.length, 6);
    for (const [, end] of tight) {
      const dist = AutoMovieGeometryMath.hypot(end.x - 0.06, end.y - 0.84, end.z);
      assert.ok(dist <= 0.08 * 0.70 + 1e-9, `endpoint reached ${dist} m against 0.08 m ray hit`);
    }
    // Left (indices 0..2) and right (indices 3..5) struts are exact sagittal mirrors.
    for (let i: number = 0; i < 3; ++i) {
      const [a0, a1] = tight[i]!;
      const [b0, b1] = tight[i + 3]!;
      for (const [p, q] of [[a0, b0], [a1, b1]] as const) {
        assert.ok(Math.abs(p.x - q.x) < 1e-12);
        assert.ok(Math.abs(p.y - q.y) < 1e-12);
        assert.ok(Math.abs(p.z + q.z) < 1e-12);
      }
    }
  });

  test("authored correspondence weights isolate regions, preserve symmetry, and avoid flank/thigh leakage", (): void => {
    // Symmetric humanoid proxy: trunk + left/right hanging arms + left/right legs,
    // with vertices on trunk flanks adjacent to arms and medial thighs adjacent to each other.
    const positions: number[] = [];
    const indices: number[] = [];
    const coords: number[] = [];
    const partnersList: number[] = [];
    const owners: readonly string[] = ["trunk", "arm.left", "arm.right", "leg.left", "leg.right"];

    // 4 trunk flank vertices (left/right pairs at chest/waist) + 2 shoulder seam vertices
    // + 2 arm shaft vertices + 2 medial thigh vertices.
    const addSymPair = (
      x: number,
      y: number,
      zAbs: number,
      leftOwner: number,
      rightOwner: number,
    ): [number, number] => {
      const vl: number = positions.length / 3;
      positions.push(x, y, -zAbs);
      coords.push(leftOwner, 0, 0);
      const vr: number = positions.length / 3;
      positions.push(x, y, zAbs);
      coords.push(rightOwner, 0, 0);
      partnersList[vl] = vr;
      partnersList[vr] = vl;
      return [vl, vr];
    };

    const [flankL, flankR] = addSymPair(0, 1.10, 0.14, 0, 0); // ribcage below axilla (y=1.24)
    const [seamTrunkL, seamTrunkR] = addSymPair(0, 1.32, 0.16, 0, 0); // shoulder collar on trunk
    const [seamArmL, seamArmR] = addSymPair(0, 1.32, 0.18, 1, 2); // shoulder collar on arm
    const [midArmL, midArmR] = addSymPair(0, 1.10, 0.22, 1, 2); // hanging arm beside flank!
    const [hipTrunkL, hipTrunkR] = addSymPair(0, 1.00, 0.12, 0, 0); // waist above hips hold
    const [thighL, thighR] = addSymPair(0, 0.72, 0.04, 3, 4); // medial thighs close to midline!

    // Isolate the direct scores at the two joints from seam smoothing.
    const neckBase = addSymPair(0.10, 1.40, 0.04, 0, 0);
    const headBase = addSymPair(0.10, 1.52, 0.04, 0, 0);
    // Triangles across shoulder seam + along arm + on trunk
    indices.push(
      flankL, seamTrunkL, seamArmL,
      seamTrunkL, seamArmL, midArmL,
      flankR, seamArmR, seamTrunkR,
      seamTrunkR, midArmR, seamArmR,
      hipTrunkL, flankL, thighL,
      hipTrunkR, thighR, flankR,
    );

    const at = (bone: string, parent: string | null, x: number, y: number, z: number) => ({
      bone,
      parent,
      localRotation: still,
      worldRotation: still,
      worldPosition: { x, y, z },
    });
    const restBones = [
      at("hips", null, 0, 0.90, 0),
      at("spine", "hips", 0, 1.05, 0),
      at("chest", "spine", 0, 1.22, 0),
      at("neck", "chest", 0, 1.40, 0),
      at("head", "neck", 0, 1.52, 0),
      at("leftShoulder", "chest", 0, 1.35, -0.08),
      at("leftUpperArm", "leftShoulder", 0, 1.34, -0.18),
      at("leftLowerArm", "leftUpperArm", 0, 1.04, -0.22),
      at("leftHand", "leftLowerArm", 0, 0.78, -0.24),
      at("rightShoulder", "chest", 0, 1.35, 0.08),
      at("rightUpperArm", "rightShoulder", 0, 1.34, 0.18),
      at("rightLowerArm", "rightUpperArm", 0, 1.04, 0.22),
      at("rightHand", "rightLowerArm", 0, 0.78, 0.24),
      at("leftUpperLeg", "hips", 0, 0.85, -0.09),
      at("leftLowerLeg", "leftUpperLeg", 0, 0.45, -0.09),
      at("leftFoot", "leftLowerLeg", 0, 0.08, -0.09),
      at("rightUpperLeg", "hips", 0, 0.85, 0.09),
      at("rightLowerLeg", "rightUpperLeg", 0, 0.45, 0.09),
      at("rightFoot", "rightLowerLeg", 0, 0.08, 0.09),
    ];
    const palette: readonly string[] = restBones.map((b) => b.bone);
    let observedSubStage: string | undefined;
    const result = bindHumanBodySkin({
      positions,
      indices,
      palette,
      jointPositions: new Map(
        restBones.map((b) => [b.bone, [b.worldPosition.x, b.worldPosition.y, b.worldPosition.z]]),
      ),
      bones: restBones.map((b) => ({ bone: b.bone, parent: b.parent, rest: none, constraint: null })),
      restBones,
      jointAxes: {},
      restFrames: {},
      helpers: [],
      given: new Map(),
      ends: new Map(),
      pivots: [],
      held: new Map(),
      plates: new Int32Array(positions.length / 3).fill(-1),
      owners,
      coordinates: coords,
      partners: Int32Array.from(partnersList),
    }, {
      lap: (): void => {},
      onSubStage: (e): void => {
        if (e.stage === "bodyWeights") observedSubStage = e.subStage;
      },
    });
    assert.equal(observedSubStage, "authored");

    const weightOf = (v: number, boneName: string): number => {
      const slot: number = palette.indexOf(boneName);
      let sum: number = 0;
      for (let k: number = 8 * v; k < 8 * v + 8; ++k) {
        if (result.boneIndices[k] === slot) sum += result.weights[k]!;
      }
      return sum;
    };
    // 1. Every vertex normalizes to 1.0.
    for (let v: number = 0; v < positions.length / 3; ++v) {
      let s: number = 0;
      for (let k: number = 8 * v; k < 8 * v + 8; ++k) s += result.weights[k]!;
      assert.ok(Math.abs(s - 1) < 1e-6, `vertex ${v} sum=${s}`);
    }
    for (const v of neckBase) {
      assert.equal(weightOf(v, "head"), 0);
      assert.ok(weightOf(v, "neck") > 0);
    }
    for (const v of headBase) assert.ok(weightOf(v, "head") > 0);
    // 2. Zero arm leakage onto ribcage flank below chest hold.
    assert.equal(weightOf(flankL, "leftUpperArm"), 0);
    assert.equal(weightOf(flankR, "rightUpperArm"), 0);
    // 3. Zero opposite-thigh leakage on medial thighs.
    assert.equal(weightOf(thighL, "rightUpperLeg"), 0);
    assert.equal(weightOf(thighR, "leftUpperLeg"), 0);
    // 4. Zero leg leakage onto waist above hips hold.
    assert.equal(weightOf(hipTrunkL, "leftUpperLeg"), 0);
    // 5. Smooth seam transition at shoulder collar (trunk seam receives arm/shoulder blend).
    assert.ok(weightOf(seamTrunkL, "leftUpperArm") > 0, "shoulder seam should smoothly blend");
    assert.ok(weightOf(seamArmL, "leftUpperArm") > 0.2, "arm collar follows upper arm");
    // 6. Exact sagittal weight mirroring between left and right pairs.
    assert.ok(
      Math.abs(weightOf(seamTrunkL, "leftUpperArm") - weightOf(seamTrunkR, "rightUpperArm")) < 1e-6,
    );
    assert.ok(
      Math.abs(weightOf(midArmL, "leftUpperArm") - weightOf(midArmR, "rightUpperArm")) < 1e-6,
    );
  });
});
