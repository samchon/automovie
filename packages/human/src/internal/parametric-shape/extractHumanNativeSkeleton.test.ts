import assert from "node:assert/strict";

import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieHumanF1 } from "../../generation/AutoMovieHumanF1";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import { extractHumanNativeSkeleton } from "./extractHumanNativeSkeleton";
import { syncHumanParametricSkeleton } from "./syncHumanParametricSkeleton";

/**
 * Complete synthetic material inputs with round numbers, after
 * resolveHumanEngineeringCases.test.ts's fixture precedent. No specimen
 * constants: the test verifies only that the extraction and the full native
 * path compose the same skeleton, an invariant independent of the values.
 */
function createSyntheticFields(): IAutoMovieHumanF1NativeLaw.IFields {
  return {
    hipJointCentreBreadth: 180,
    breastProjection: 40,
    wall: {
      hipSkin: { depth: 200, breadth: 320 },
      omphalionWall: { depth: 180, breadth: 260 },
      underbustWall: { depth: 190, breadth: 270 },
      bustWall: { depth: 210, breadth: 280 },
      neckSkin: { depth: 100, breadth: 105 },
      headSkin: { depth: 185, breadth: 145 },
    },
    roots: {
      arm: { depth: 95, breadth: 90 },
      leg: { depth: 150, breadth: 155 },
      breast: { depth: 110, breadth: 120 },
      nose: { depth: 30, breadth: 32 },
    },
    arm: {
      upperArm: { depth: 85, breadth: 80 },
      elbow: { depth: 65, breadth: 68 },
      forearm: { depth: 70, breadth: 72 },
      wrist: { depth: 42, breadth: 54 },
    },
    leg: {
      knee: { depth: 105, breadth: 100 },
      calf: { depth: 108, breadth: 106 },
      ankle: { depth: 75, breadth: 64 },
    },
    extremities: {
      hand: { depth: 28, breadth: 78 },
      finger: { depth: 15, breadth: 16 },
      foot: { depth: 70, breadth: 92 },
      toe: { depth: 18, breadth: 20 },
    },
    lengths: {
      pelvisToThorax: 430,
      thoraxToHead: 210,
      headHeight: 225,
      upperArm: 280,
      forearm: 240,
      thigh: 400,
      shank: 380,
      handLength: 175,
      handBreadth: 78,
      footLength: 245,
      footBreadth: 92,
      phalanges: {
        "finger.index": [38, 22, 16],
      },
    },
  };
}

/**
 * Lightweight pass-through `IPrepared` stub that exercises the complete real
 * `AutoMovieHumanF1.nativeFrom` skeleton chain (`chain` -> `hipSupport` ->
 * `resolve` -> `frames`) without running full B-rep loft construction.
 */
function createSkeletonCapturePrepared(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): IAutoMovieHumanF1NativeLaw.IPrepared {
  return {
    fields,
    calibration: {
      nativeSourceReadAttempts: 0,
      originalProjection: {
        point0ReadAttempts: 0,
        axis2ReadAttempts: 0,
      },
      milliseconds: 0,
    },
    apply: (
      _next: IAutoMovieHumanF1NativeLaw.IFields,
      bone: IAutoMovieHumanF1.IAssembly,
    ): IAutoMovieHumanF1.IAssembly => bone,
    tapeFamilies: (): IAutoMovieHumanF1NativeLaw.ITapeFamilies => {
      throw new Error("tapeFamilies is unused by skeleton extraction tests");
    },
  };
}

/** Worst joint-centre error in millimetres between two frames. */
function originErrorMm(
  a: IAutoMovieHumanSegmentFrame,
  b: IAutoMovieHumanSegmentFrame,
): number {
  return Math.hypot(
    a.origin[0] - b.origin[0],
    a.origin[1] - b.origin[1],
    a.origin[2] - b.origin[2],
  );
}

/** Worst absolute component error between two frames' unit axes. */
function axesError(
  a: IAutoMovieHumanSegmentFrame,
  b: IAutoMovieHumanSegmentFrame,
): number {
  let worst: number = 0;
  for (let axis: number = 0; axis < 3; ++axis)
    for (let row: number = 0; row < 3; ++row)
      worst = Math.max(worst, Math.abs(a.axes[axis]![row]! - b.axes[axis]![row]!));
  return worst;
}

describe("extractHumanNativeSkeleton", () => {
  test("reproduces the full native path's rest frames within a micrometre", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const prepared: IAutoMovieHumanF1NativeLaw.IPrepared =
      createSkeletonCapturePrepared(base);
    // Modest perturbations exercise the same scaling paths while keeping the
    // deep anatomy well inside its admitted domain.
    const variants: IAutoMovieHumanF1NativeLaw.IFields[] = [
      base,
      {
        ...base,
        lengths: { ...base.lengths, thigh: 410, shank: 375 },
      },
      {
        ...base,
        lengths: { ...base.lengths, pelvisToThorax: 440, thoraxToHead: 205 },
      },
      {
        ...base,
        hipJointCentreBreadth: 168,
      },
      {
        ...base,
        wall: {
          ...base.wall,
          bustWall: { depth: 220, breadth: 290 },
          hipSkin: { depth: 208, breadth: 330 },
        },
      },
      {
        ...base,
        hipJointCentreBreadth: 186,
        breastProjection: 44,
        wall: { ...base.wall, neckSkin: { depth: 104, breadth: 108 } },
        arm: { ...base.arm, upperArm: { depth: 88, breadth: 83 } },
        lengths: {
          ...base.lengths,
          thigh: 404,
          upperArm: 284,
          forearm: 236,
          headHeight: 229,
        },
      },
    ];

    // One micrometre (1e-6 m) in millimetres: the synchronization contract.
    const MICRON_IN_MM: number = 1e-3;
    let worstOrigin: number = 0;
    let worstAxes: number = 0;
    for (const fields of variants) {
      const extraction = extractHumanNativeSkeleton(fields);
      const assembly: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(
        fields,
        prepared,
      );

      // Identical segment key sets.
      assert.deepEqual(
        [...extraction.frames.keys()].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
        [...assembly.frames.keys()].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
      );

      for (const [name, frame] of extraction.frames) {
        if (name === "eye")
          // The assembly re-derives the eye datum through the wall-driven
          // chamber shift downstream of the chain; that coupling belongs to
          // surface evaluation, not to the skeleton rest configuration.
          continue;
        const other: IAutoMovieHumanSegmentFrame | undefined =
          assembly.frames.get(name);
        assert.ok(other !== undefined, `missing frame ${name}`);
        worstOrigin = Math.max(worstOrigin, originErrorMm(frame, other));
        worstAxes = Math.max(worstAxes, axesError(frame, other));
        assert.ok(
          originErrorMm(frame, other) < MICRON_IN_MM,
          `joint centre ${name} diverged by ${originErrorMm(frame, other)} mm`,
        );
        assert.ok(
          axesError(frame, other) < 1e-9,
          `frame axes ${name} diverged by ${axesError(frame, other)}`,
        );
      }
    }
    // Both compositions are the same arithmetic in the same order; the worst
    // observed error is pure forwarding of identical numbers.
    assert.ok(
      worstOrigin === 0,
      `expected bit-identical origins, got ${worstOrigin}`,
    );
    assert.ok(worstAxes === 0, `expected bit-identical axes, got ${worstAxes}`);
  });

  test("tissue fields never move the skeleton", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const tissueOnly: IAutoMovieHumanF1NativeLaw.IFields = {
      ...base,
      breastProjection: 52,
      wall: {
        hipSkin: { depth: 214, breadth: 336 },
        omphalionWall: { depth: 176, breadth: 252 },
        underbustWall: { depth: 196, breadth: 276 },
        bustWall: { depth: 224, breadth: 296 },
        neckSkin: { depth: 106, breadth: 110 },
        headSkin: { depth: 188, breadth: 149 },
      },
      roots: {
        arm: { depth: 99, breadth: 94 },
        leg: { depth: 158, breadth: 162 },
        breast: { depth: 116, breadth: 126 },
        nose: { depth: 31, breadth: 34 },
      },
      arm: {
        upperArm: { depth: 90, breadth: 85 },
        elbow: { depth: 68, breadth: 71 },
        forearm: { depth: 74, breadth: 76 },
        wrist: { depth: 44, breadth: 57 },
      },
      leg: {
        knee: { depth: 110, breadth: 104 },
        calf: { depth: 113, breadth: 110 },
        ankle: { depth: 78, breadth: 67 },
      },
      extremities: {
        hand: { depth: 30, breadth: 82 },
        finger: { depth: 16, breadth: 17 },
        foot: { depth: 73, breadth: 96 },
        toe: { depth: 19, breadth: 21 },
      },
    };
    const before = extractHumanNativeSkeleton(base);
    const after = extractHumanNativeSkeleton(tissueOnly);
    assert.deepEqual(
      [...after.frames.keys()].sort((a: string, b: string): number =>
        a.localeCompare(b),
      ),
      [...before.frames.keys()].sort((a: string, b: string): number =>
        a.localeCompare(b),
      ),
    );
    for (const [name, frame] of before.frames) {
      const other: IAutoMovieHumanSegmentFrame = after.frames.get(name)!;
      assert.ok(
        originErrorMm(frame, other) === 0 && axesError(frame, other) === 0,
        `tissue-only edits must leave ${name} bit-identical`,
      );
    }
  });

  test("synchronizes 55-bone restTransforms and head-tracked jaw pivot within 1e-6 m", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const taller: IAutoMovieHumanF1NativeLaw.IFields = {
      ...base,
      lengths: {
        ...base.lengths,
        pelvisToThorax: 465,
        thoraxToHead: 225,
        thigh: 425,
      },
    };
    const baseRest = extractHumanNativeSkeleton(base);
    const tallerRest = extractHumanNativeSkeleton(taller);
    const baseHead: IAutoMovieHumanSegmentFrame = baseRest.frames.get("head")!;
    const syntheticJaw: IHumanJawRig = {
      pivot: [
        baseHead.origin[0] / 1000 + 0.01,
        baseHead.origin[1] / 1000 - 0.03,
        0,
      ],
      incisor: [
        baseHead.origin[0] / 1000 + 0.08,
        baseHead.origin[1] / 1000 - 0.07,
        0,
      ],
      facialJaw: [
        baseHead.origin[0] / 1000 + 0.01,
        baseHead.origin[1] / 1000 - 0.03,
        0,
      ],
      headTurn: 0,
      reach: 0.08,
      flexionLimit: 35,
      channels: [],
    };

    const neutralSync = syncHumanParametricSkeleton(
      baseRest.frames,
      syntheticJaw,
      baseRest.frames,
    );
    const directNeutral = deriveHumanSkinSkeleton(baseRest.frames, syntheticJaw);
    assert.equal(
      Object.keys(neutralSync.restTransforms).length,
      directNeutral.skeleton.bones.length,
    );
    for (const bone of directNeutral.skeleton.bones) {
      const synced = neutralSync.restTransforms[bone.bone]!;
      assert.equal(synced.translation.x, bone.rest.translation.x);
      assert.equal(synced.translation.y, bone.rest.translation.y);
      assert.equal(synced.translation.z, bone.rest.translation.z);
    }

    const tallerSync = syncHumanParametricSkeleton(
      tallerRest.frames,
      syntheticJaw,
      baseRest.frames,
    );
    // Pelvis-to-thorax increase lifts spine/chest/upperChest/neck/head, and the
    // jaw follows the head frame rigidly so its local rest offset under `head`
    // stays invariant within 1e-6 m.
    const baseJawLocal = neutralSync.restTransforms.jaw!.translation;
    const tallerJawLocal = tallerSync.restTransforms.jaw!.translation;
    const jawDrift: number = Math.hypot(
      tallerJawLocal.x - baseJawLocal.x,
      tallerJawLocal.y - baseJawLocal.y,
      tallerJawLocal.z - baseJawLocal.z,
    );
    assert.ok(jawDrift < 1e-6, `jaw local offset drifted by ${jawDrift} m`);
    // Longer thigh lowers hips-relative knee / lifts hips in standing frame.
    const baseHipsY: number = neutralSync.restTransforms.hips!.translation.y;
    const tallerHipsY: number = tallerSync.restTransforms.hips!.translation.y;
    assert.ok(
      Math.abs(tallerHipsY - baseHipsY) > 0.01,
      "thigh length change must move standing hips rest height",
    );
  });
});
