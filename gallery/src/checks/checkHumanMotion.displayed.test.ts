import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { SceneTrack } from "../scenes/SceneTrack";
import { readPerformance } from "../takes/package/readPerformance";
import { checkHumanMotion } from "./checkHumanMotion";
import { checkPickupTakes } from "./checkPickupTakes";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/**
 * Deterministic unit coverage for `checkHumanMotion.displayedCast` and the
 * `humanVerdicts(..., display)` decoded-cast contract:
 *
 * 1. Canonical aliasing (`*HalluxProximal -> *Toes`), display-only joint
 *    filtering, world-axis conversion (`storedFigureToWorld`), and bounded
 *    single-seek decoding per instant across multiple figures.
 * 2. Direct shifted-floor detection, relative ROM failure (without live
 *    clinical fallback), duplicate/missing bone refusal, and single-read work
 *    counts through `compiler.motion.audit.humanVerdicts(..., display)`.
 */
describe("checkHumanMotion displayedCast", () => {
  test("decodes canonical world bones, aliases hallux to toes, and drops display-only joints", () => {
    const orders: string[][] = [
      ["hips", "leftHalluxProximal", "helperTwistJoint"],
      ["hips", "rightHalluxProximal"],
    ];
    const encoded = SceneTrack.record(
      2,
      (frame: number): SceneTrack.IPlacement[][] => [
        [
          { bone: "hips", position: { x: 0.1, y: 1.0 + frame * 0.1, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          { bone: "leftHalluxProximal", position: { x: -0.1, y: 0.02, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          { bone: "helperTwistJoint", position: { x: 9, y: 9, z: 9 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        ],
        [
          { bone: "hips", position: { x: 0.4, y: 0.9, z: -0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          { bone: "rightHalluxProximal", position: { x: 0.5, y: 0.02, z: -0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        ],
      ],
      { subjects: ["a", "b"], time: (frame: number): number => frame * 0.5 },
      orders,
      false,
    );
    assert.ok(encoded.packed.success && encoded.packed.value !== null);
    const cast = checkHumanMotion.displayedCast({
      figures: [{ subject: "a" }, { subject: "b" }],
      track: {
        fps: 2,
        frames: encoded.packed.value.frames,
        duration: encoded.end,
        orders: encoded.orders,
        values: encoded.packed.value.values,
        figures: [],
      },
    });

    const subjects = cast.read(0.25);
    assert.deepEqual(subjects.map(({ subject }) => subject), ["a", "b"]);
    assert.deepEqual(subjects[0]!.bones.map(({ bone }) => bone), ["hips", "leftToes"]);
    assert.deepEqual(subjects[1]!.bones.map(({ bone }) => bone), ["hips", "rightToes"]);
    // storedFigureToWorld exchanges X and Z; midpoint between frame 0 (y=1.0) and frame 1 (y=1.1) is y=1.05.
    const hipsA = subjects[0]!.bones[0]!;
    assert.ok(Math.abs(hipsA.position.x - 0.2) < 1e-3);
    assert.ok(Math.abs(hipsA.position.y - 1.05) < 1e-3);
    assert.ok(Math.abs(hipsA.position.z - 0.1) < 1e-3);
  });

  test("single-read work count, shifted floor, relative ROM violation, and duplicate/missing bone refusal", () => {
    const played = checkPickupTakes.play(compiler, "column-to-square", 0);
    const base = checkHumanMotion.displayedCast(played.baked);
    const rate = 24;
    const interval = { start: 0, end: 0.25 };

    // 1. Single synchronous read per distinct audit time (no redundant per-subject calls).
    const readTimes: number[] = [];
    const counted: IAutoMovieCompilerMotion.IDisplayedCast = {
      read(seconds: number) {
        readTimes.push(seconds);
        return base.read(seconds);
      },
    };
    const clean = readPerformance.humanVerdicts(compiler, played.performance, rate, interval, counted);
    assert.ok(clean.success, clean.success ? undefined : JSON.stringify(clean.errors));
    assert.equal(clean.value.clean, true);
    assert.equal(readTimes.length, new Set(readTimes).size, "each distinct audit instant reads the displayed cast once");

    // 2. Direct shifted floor (-20 mm) triggers a floor finding.
    const shifted = readPerformance.humanVerdicts(compiler, played.performance, rate, interval, {
      read(seconds: number) {
        return base.read(seconds).map((entry) => ({
          ...entry,
          bones: entry.bones.map((bone) => ({
            ...bone,
            position: { ...bone.position, y: bone.position.y - 0.02 },
          })),
        }));
      },
    });
    assert.ok(shifted.success, shifted.success ? undefined : JSON.stringify(shifted.errors));
    assert.ok(shifted.value.findings.some((finding) => finding.check === "floor"));

    // 3. Relative ROM violation (180-degree knee hyper-twist) fails without live clinical fallback.
    const halfTurn = { x: 1, y: 0, z: 0, w: 0 } as const;
    const twisted = readPerformance.humanVerdicts(compiler, played.performance, rate, interval, {
      read(seconds: number) {
        return base.read(seconds).map((entry) => ({
          ...entry,
          bones: entry.bones.map((bone) =>
            bone.bone !== "leftLowerLeg"
              ? bone
              : { ...bone, rotation: AutoMovieGeometryQuaternion.multiply(bone.rotation, halfTurn) },
          ),
        }));
      },
    });
    assert.ok(twisted.success, twisted.success ? undefined : JSON.stringify(twisted.errors));
    assert.equal(twisted.value.clean, false, "relative ROM violation on decoded cast must not pass");
    assert.ok(twisted.value.findings.some((finding) => finding.check === "range"));

    // 4. Missing canonical bone refuses.
    const missingBone = readPerformance.humanVerdicts(compiler, played.performance, rate, interval, {
      read(seconds: number) {
        return base.read(seconds).map((entry) => ({
          ...entry,
          bones: entry.bones.filter((bone) => bone.bone !== "head"),
        }));
      },
    });
    assert.equal(missingBone.success, false, "missing canonical bone in IDisplayedCast must refuse");

    // 5. Duplicate canonical bone refuses.
    const duplicateBone = readPerformance.humanVerdicts(compiler, played.performance, rate, interval, {
      read(seconds: number) {
        return base.read(seconds).map((entry) => ({
          ...entry,
          bones: [...entry.bones, entry.bones[0]!],
        }));
      },
    });
    assert.equal(duplicateBone.success, false, "duplicate canonical bone in IDisplayedCast must refuse");
  }, 120_000);
});
