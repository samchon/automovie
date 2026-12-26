import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { powBinary64 } from "../binary64/binary64Operations";
import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import { solveFlatDenseSystem } from "../dense-linear-algebra/solveFlatDenseSystem";
import type { IHermiteField } from "./IHermiteField";
import { evaluateHermiteField } from "./evaluateHermiteField";
import { fitHermiteField } from "./fitHermiteField";

describe("fitHermiteField", (): void => {
  // Fibonacci points on a sphere of radius 0.05 m, normals outward.
  const radius: number = 0.05;
  const count: number = 40;
  const centres: number[] = [];
  const normals: number[] = [];
  for (let k: number = 0; k < count; ++k) {
    const y: number = 1 - (2 * (k + 0.5)) / count;
    const ring: number = Math.sqrt(1 - y * y);
    const angle: number = k * Math.PI * (3 - Math.sqrt(5));
    const n: number[] = [ring * Math.cos(angle), y, ring * Math.sin(angle)];
    normals.push(...n);
    centres.push(...n.map((value: number): number => value * radius));
  }
  const field: IHermiteField = fitHermiteField(centres, normals)!;
  const gradient: Float64Array = new Float64Array(3);

  it("interpolates zero and the normal at every centre", (): void => {
    for (let k: number = 0; k < count; ++k) {
      const value: number = evaluateHermiteField(
        field,
        centres[3 * k]!,
        centres[3 * k + 1]!,
        centres[3 * k + 2]!,
        gradient,
      );
      assert.ok(Math.abs(value) < 1e-12, `value ${value}`);
      for (let axis: number = 0; axis < 3; ++axis)
        assert.ok(Math.abs(gradient[axis]! - normals[3 * k + axis]!) < 1e-8);
    }
  });

  it("is negative inside and positive outside", (): void => {
    assert.ok(evaluateHermiteField(field, 0, 0, 0, gradient) < 0);
    assert.ok(evaluateHermiteField(field, 0, 2 * radius, 0, gradient) > 0);
  });

  it("matches its gradient by central differences", (): void => {
    const step: number = 1e-6;
    for (const point of [
      [0.01, 0.02, -0.03],
      [0.06, -0.01, 0.02],
    ]) {
      evaluateHermiteField(field, point[0]!, point[1]!, point[2]!, gradient);
      const analytic: number[] = Array.from(gradient);
      for (let axis: number = 0; axis < 3; ++axis) {
        const ahead: number[] = point.slice();
        const behind: number[] = point.slice();
        ahead[axis] = ahead[axis]! + step;
        behind[axis] = behind[axis]! - step;
        const numeric: number =
          (evaluateHermiteField(field, ahead[0]!, ahead[1]!, ahead[2]!, gradient) -
            evaluateHermiteField(field, behind[0]!, behind[1]!, behind[2]!, gradient)) /
          (2 * step);
        assert.ok(Math.abs(numeric - analytic[axis]!) < 1e-6, `${numeric} ${analytic[axis]}`);
      }
    }
  });

  it("matches solveDenseSystem over rows of numbers bitwise (0 ULP) and returns null on singular input", (): void => {
    const subCount: number = 10;
    const subCentres: number[] = centres.slice(0, subCount * 3);
    const subNormals: number[] = normals.slice(0, subCount * 3);
    const rows: number[][] = [];
    const right: number[] = [];
    for (let k: number = 0; k < subCount; ++k) {
      const value: number[] = [];
      const grad: number[][] = [[], [], []];
      for (let j: number = 0; j < subCount; ++j) {
        const ux: number = subCentres[3 * k]! - subCentres[3 * j]!;
        const uy: number = subCentres[3 * k + 1]! - subCentres[3 * j + 1]!;
        const uz: number = subCentres[3 * k + 2]! - subCentres[3 * j + 2]!;
        const u: number[] = [ux, uy, uz];
        // These chords are at most 0.1 m. Use the binary64 sum of squares
        // so both solvers receive the same rows on every host.
        const r: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
        value.push(powBinary64(r, 3), 3 * r * ux, 3 * r * uy, 3 * r * uz);
        for (let b: number = 0; b < 3; ++b) {
          grad[b]!.push(3 * r * u[b]!);
          for (let a: number = 0; a < 3; ++a)
            grad[b]!.push(
              r === 0 ? 0 : 3 * ((u[a]! * u[b]!) / r + (a === b ? r : 0)),
            );
        }
      }
      rows.push(value, ...grad);
      right.push(
        0,
        subNormals[3 * k]!,
        subNormals[3 * k + 1]!,
        subNormals[3 * k + 2]!,
      );
    }
    const plain: number[] | null = solveDenseSystem(rows, right);
    assert.ok(plain !== null);
    const fastField: IHermiteField | null = fitHermiteField(
      subCentres,
      subNormals,
    );
    assert.ok(fastField !== null);
    for (let j: number = 0; j < subCount; ++j) {
      assert.ok(Object.is(fastField.alphas[j], plain[4 * j]));
      assert.ok(Object.is(fastField.betas[3 * j], plain[4 * j + 1]));
      assert.ok(Object.is(fastField.betas[3 * j + 1], plain[4 * j + 2]));
      assert.ok(Object.is(fastField.betas[3 * j + 2], plain[4 * j + 3]));
    }
    // Singular duplicate-centre input must return null identically.
    const singularMatrix: Float64Array = new Float64Array(2 * 3);
    assert.equal(solveFlatDenseSystem(singularMatrix, 2), null);
    assert.equal(
      fitHermiteField([0, 0, 0, 0, 0, 0], [1, 0, 0, 1, 0, 0]),
      null,
    );
  });

  it("snapshots the centres once and reads each constraint normal once", (): void => {
    const m: number = 12;
    const rawCentres: number[] = centres.slice(0, m * 3);
    const rawNormals: number[] = normals.slice(0, m * 3);
    let centreReads: number = 0;
    let normalReads: number = 0;
    const countingCentres: ArrayLike<number> = new Proxy<number[]>(rawCentres, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) centreReads += 1;
        return Reflect.get(target, prop);
      },
    });
    const countingNormals: ArrayLike<number> = new Proxy<number[]>(rawNormals, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) normalReads += 1;
        return Reflect.get(target, prop);
      },
    });
    const fitted: IHermiteField | null = fitHermiteField(
      countingCentres,
      countingNormals,
    );
    assert.ok(fitted !== null);
    assert.equal(centreReads, 3 * m);
    assert.equal(normalReads, 3 * m);
  });
});
