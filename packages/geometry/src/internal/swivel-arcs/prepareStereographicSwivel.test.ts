import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareStereographicSwivel } from "./prepareStereographicSwivel";

function wrapAngleDiff(a: number, b: number): number {
  let d: number = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

describe("prepareStereographicSwivel", (): void => {
  // Singularity pole placed medial-posterior inside the torso, outside the
  // reachable right-arm workspace (overhead, downward, forward, lateral).
  const R: IAutoMovieVector3 = { x: -0.6, y: 0, z: -0.8 };
  const V: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const sew = prepareStereographicSwivel(R, V);
  const shoulder: IAutoMovieVector3 = { x: 0.2, y: 1.4, z: 0.05 };

  test("has zero singularity across overhead, downward, forward and lateral hemisphere", (): void => {
    const directions: readonly IAutoMovieVector3[] = [
      { x: 0, y: 1, z: 0 }, // overhead (+Y)
      { x: 0, y: -1, z: 0 }, // downward (-Y)
      { x: 0, y: 0, z: 1 }, // forward (+Z)
      { x: 1, y: 0, z: 0 }, // lateral (+X)
      { x: -1, y: 0, z: 0 }, // medial (-X)
      { x: 0.5, y: 0.7, z: 0.5 },
      { x: -0.2, y: -0.9, z: 0.3 },
      { x: 0.4, y: 0.8, z: -0.4 },
    ];
    for (const dir of directions) {
      const len: number = Math.hypot(dir.x, dir.y, dir.z);
      const wrist: IAutoMovieVector3 = {
        x: shoulder.x + (0.5 * dir.x) / len,
        y: shoulder.y + (0.5 * dir.y) / len,
        z: shoulder.z + (0.5 * dir.z) / len,
      };
      for (const psi of [-2.4, -1.1, 0, 0.75, 2.9]) {
        const pole: IAutoMovieVector3 | null = sew.poleAt(shoulder, wrist, psi);
        assert.notEqual(pole, null);
        const poleLen: number = Math.hypot(pole!.x, pole!.y, pole!.z);
        assert.ok(Math.abs(poleLen - 1) <= 1e-14);
        const elbow: IAutoMovieVector3 = {
          x: shoulder.x + 0.25 * (wrist.x - shoulder.x) + 0.22 * pole!.x,
          y: shoulder.y + 0.25 * (wrist.y - shoulder.y) + 0.22 * pole!.y,
          z: shoulder.z + 0.25 * (wrist.z - shoulder.z) + 0.22 * pole!.z,
        };
        const fwd = sew.forward(shoulder, elbow, wrist);
        assert.notEqual(fwd, null);
        assert.ok(
          Math.abs(wrapAngleDiff(fwd!.psiRadians, psi)) <= 1e-12,
          `round-trip mismatch for psi=${psi}: got ${fwd!.psiRadians}`,
        );
      }
    }
  });

  test("returns null only at the excluded pole R or degenerate shoulder-elbow-wrist configurations", (): void => {
    const wristAtPole: IAutoMovieVector3 = {
      x: shoulder.x + 0.5 * sew.R.x,
      y: shoulder.y + 0.5 * sew.R.y,
      z: shoulder.z + 0.5 * sew.R.z,
    };
    assert.equal(sew.poleAt(shoulder, wristAtPole, 0), null);
    assert.equal(sew.poleAt(shoulder, shoulder, 0), null);

    const wrist: IAutoMovieVector3 = {
      x: shoulder.x + 0.4,
      y: shoulder.y + 0.3,
      z: shoulder.z + 0.2,
    };
    const collinearElbow: IAutoMovieVector3 = {
      x: shoulder.x + 0.2,
      y: shoulder.y + 0.15,
      z: shoulder.z + 0.1,
    };
    assert.equal(sew.forward(shoulder, collinearElbow, wrist), null);
    assert.equal(sew.jacobian(shoulder, collinearElbow, wrist), null);
  });

  test("matches central finite differences for dPsiDElbow and dPsiDWrist to <= 1e-8", (): void => {
    const eps: number = 1e-6;
    const cases: readonly {
      readonly elbow: IAutoMovieVector3;
      readonly wrist: IAutoMovieVector3;
    }[] = [
      {
        elbow: { x: 0.45, y: 1.55, z: 0.15 },
        wrist: { x: 0.25, y: 1.92, z: 0.12 }, // near overhead (+Y)
      },
      {
        elbow: { x: 0.38, y: 1.12, z: -0.08 },
        wrist: { x: 0.22, y: 0.88, z: 0.04 }, // near downward (-Y)
      },
      {
        elbow: { x: 0.52, y: 1.25, z: 0.32 },
        wrist: { x: 0.31, y: 1.44, z: 0.58 }, // forward (+Z)
      },
      {
        elbow: { x: 0.48, y: 1.22, z: -0.18 },
        wrist: { x: 0.72, y: 1.38, z: 0.09 }, // lateral (+X)
      },
    ];
    for (const { elbow, wrist } of cases) {
      const jac = sew.jacobian(shoulder, elbow, wrist);
      assert.notEqual(jac, null);
      const axes: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];
      for (const axis of axes) {
        const ePlus: IAutoMovieVector3 = { ...elbow, [axis]: elbow[axis] + eps };
        const eMinus: IAutoMovieVector3 = { ...elbow, [axis]: elbow[axis] - eps };
        const fEPlus = sew.forward(shoulder, ePlus, wrist)!;
        const fEMinus = sew.forward(shoulder, eMinus, wrist)!;
        const fdE: number = wrapAngleDiff(fEPlus.psiRadians, fEMinus.psiRadians) / (2 * eps);
        assert.ok(
          Math.abs(jac!.dPsiDElbow[axis] - fdE) <= 1e-8,
          `dPsiDElbow.${axis}: analytic=${jac!.dPsiDElbow[axis]} fd=${fdE}`,
        );

        const wPlus: IAutoMovieVector3 = { ...wrist, [axis]: wrist[axis] + eps };
        const wMinus: IAutoMovieVector3 = { ...wrist, [axis]: wrist[axis] - eps };
        const fWPlus = sew.forward(shoulder, elbow, wPlus)!;
        const fWMinus = sew.forward(shoulder, elbow, wMinus)!;
        const fdW: number = wrapAngleDiff(fWPlus.psiRadians, fWMinus.psiRadians) / (2 * eps);
        assert.ok(
          Math.abs(jac!.dPsiDWrist[axis] - fdW) <= 1e-8,
          `dPsiDWrist.${axis}: analytic=${jac!.dPsiDWrist[axis]} fd=${fdW}`,
        );
      }
    }
  });
});
