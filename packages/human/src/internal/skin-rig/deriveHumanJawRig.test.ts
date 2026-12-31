import { AutoMovieGeometrySolidQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import type { IHumanJawLimits } from "./IHumanJawLimits";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { humanJawSeparation } from "./humanJawSeparation";

const LIMITS: IHumanJawLimits = {
  mouthOpening: 50, mandibularLaterotrusion: 9, mandibularProtrusion: 7, mandibularWidth: 98,
};
const { mouth } = createHumanSkinTubeFace();

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= tolerance, `${label}[${k}]: ${value} vs ${expected[k]}`));
}

function channel(rig: IHumanJawRig, name: IHumanJawRig.IChannel["channel"]): IHumanJawRig.IChannel {
  return rig.channels.find((row): boolean => row.channel === name)!;
}

describe("deriveHumanJawRig", (): void => {
  const rig: IHumanJawRig = deriveHumanJawRig(mouth, LIMITS);

  test("opens about its joint until the incisors stand the measured opening apart", (): void => {
    close(rig.pivot, [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0], 0, "joint");
    close(channel(rig, "jawOpen").residual, [0, 0, 0], 0, "slide");
    close([rig.metric.maximum, humanJawSeparation(rig.metric, rig.flexionLimit)], [50, 50], 1e-9, "opening");
    assert.ok(humanJawSeparation(rig.metric, 0) === rig.metric.neutral);
  });

  test("moves the incisors aside and forward by the measured ways", (): void => {
    const left: IHumanJawRig.IChannel = channel(rig, "jawLeft");
    const right: IHumanJawRig.IChannel = channel(rig, "jawRight");
    close([1000 * left.incisorShift[2], 1000 * right.incisorShift[2]], [-9, 9], 1e-9, "aside");
    close(right.incisorShift.slice(0, 2), left.incisorShift.slice(0, 2), 1e-12, "mirror");
    close([right.flexion, right.abduction, right.twist], [left.flexion, -left.abduction, -left.twist], 1e-9, "angles");
    assert.ok(Math.abs(1000 * channel(rig, "jawForward").incisorShift[0] - 7) < 1e-9);
    // The condyle of the near side keeps its place.
    const condyle: AutoMovieVector3Tuple = [0, 0.03, -0.049];
    const moved: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(left.rotation, condyle);
    close(moved.map((value, k): number => value + left.residual[k]!), condyle, 1e-12, "condyle");
  });

  test.each(["left", "right"])("the remaining lower %s incisor travels nine millimetres either way", (side) => {
    const teeth = mouth.teeth.filter(({ name }) => name !== `lower.${side === "left" ? "right" : "left"}.centralIncisor`);
    const one = deriveHumanJawRig({ ...mouth, teeth }, LIMITS);
    for (const sign of [-1, 1]) {
      const row = channel(one, sign < 0 ? "jawLeft" : "jawRight");
      assert.ok(Math.abs(1000 * row.incisorShift[2] - sign * 9) < 1e-9);
      const pivot: AutoMovieVector3Tuple = [0, 0, sign * 0.049];
      close(AutoMovieGeometrySolidQuaternion.rotate(row.rotation, pivot).map((v, i) => v + row.residual[i]!), pivot, 1e-12, "fixed condyle");
    }
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const limited = deriveHumanJawRig({ ...mouth, teeth }, { ...LIMITS, mandibularLaterotrusion: 400 }, undefined, notes);
    assert.deepEqual(notes.map((note) => note.contract), ["the lateral travel of the incisors"]);
    for (const name of ["jawLeft", "jawRight"] as const)
      assert.ok(Math.abs(1000 * Math.abs(channel(limited, name).incisorShift[2]) - limited.metric.lateral) < 1e-9);
  });

  test("splits each turn into the jaw's angles in the engine's order", (): void => {
    for (const { flexion, abduction, twist, rotation, channel: name } of rig.channels) {
      const q: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.multiply(
        AutoMovieGeometrySolidQuaternion.multiply(AutoMovieGeometrySolidQuaternion.fromAxisAngle([1, 0, 0], twist), AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, -1, 0], abduction)),
        AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, -1], flexion),
      );
      const sign: number = q[3] * rotation[3] < 0 ? -1 : 1;
      close(q.map((x: number): number => sign * x), rotation, 1e-12, name);
    }
  });

  test("a jaw that cannot open so far opens a quarter turn and says so", (): void => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const wide: IHumanJawRig = deriveHumanJawRig(mouth, { ...LIMITS, mouthOpening: 400 }, undefined, notes);
    assert.ok(Math.abs(wide.flexionLimit - 90) < 1e-9, `${wide.flexionLimit}`);
    assert.equal(notes.length, 1);
  });

  test("without incisors the measured opening is a chord at stomion about the supplied pivot", () => {
    const bare = { ...mouth, teeth: [], front: 120, stomion: 1450 };
    // The first radius is 50 mm, so the chord subtends an equilateral
    // triangle. At twice that radius the cosine is 1 - 50² / (2 × 100²).
    for (const [pivot, cosine] of [
      [[0.08, 1.48, 0], 0.5],
      [[0.04, 1.51, 0], 0.875],
    ] as const) {
      const jaw = deriveHumanJawRig(bare, LIMITS, [...pivot]);
      close(jaw.pivot, pivot, 0, "hinge");
      close([AutoMovieGeometrySolidQuaternion.rotate(AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, -1], jaw.flexionLimit), [1, 0, 0])[0]], [cosine], 1e-9, "cosine");
    }
  });

  test("a mouth without teeth still opens", (): void => {
    const bare: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: [] }, LIMITS);
    assert.ok(Math.abs(bare.metric.maximum - 50) < 1e-9 && bare.metric.neutral === 0);
  });

  test("excludes missing central incisors and ignores wear on absent crowns", (): void => {
    const withOneMissing = mouth.teeth.map((tooth) =>
      tooth.name === "lower.left.centralIncisor"
        ? { ...tooth, crown: { ...tooth.crown, missing: true, wear: 0 } }
        : tooth.name === "lower.right.centralIncisor"
          ? { ...tooth, crown: { ...tooth.crown, wear: 0.4 } }
          : tooth,
    );
    const withOneMissingWorn = withOneMissing.map((tooth) =>
      tooth.name === "lower.left.centralIncisor"
        ? { ...tooth, crown: { ...tooth.crown, wear: 0.9 } }
        : tooth,
    );
    const withOnlyRightPresent = withOneMissing.filter(
      (tooth) => tooth.name !== "lower.left.centralIncisor",
    );
    const oneMissingRig: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: withOneMissing }, LIMITS);
    const oneMissingWornRig: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: withOneMissingWorn }, LIMITS);
    const onlyRightRig: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: withOnlyRightPresent }, LIMITS);
    assert.deepEqual(oneMissingRig, onlyRightRig);
    assert.deepEqual(oneMissingWornRig, oneMissingRig);

    const withBothLowerMissing = mouth.teeth.map((tooth) =>
      tooth.name === "lower.left.centralIncisor" || tooth.name === "lower.right.centralIncisor"
        ? { ...tooth, crown: { ...tooth.crown, missing: true, wear: 0.2 } }
        : tooth,
    );
    const withBothLowerMissingWorn = withBothLowerMissing.map((tooth) =>
      tooth.name === "lower.left.centralIncisor"
        ? { ...tooth, crown: { ...tooth.crown, wear: 0.95 } }
        : tooth,
    );
    const withoutLowerCentrals = mouth.teeth.filter(
      (tooth) => tooth.name !== "lower.left.centralIncisor" && tooth.name !== "lower.right.centralIncisor",
    );
    const bothMissingRig: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: withBothLowerMissing }, LIMITS);
    const bothMissingWornRig: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: withBothLowerMissingWorn }, LIMITS);
    const strippedLowerRig: IHumanJawRig = deriveHumanJawRig({ ...mouth, teeth: withoutLowerCentrals }, LIMITS);
    assert.deepEqual(bothMissingRig, strippedLowerRig);
    assert.deepEqual(bothMissingWornRig, bothMissingRig);
  });
});
