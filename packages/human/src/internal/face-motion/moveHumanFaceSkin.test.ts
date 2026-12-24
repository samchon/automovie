import type { IAutoMovieConstructionDiagnostic, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanFaceSheet } from "../test/skin-rig/createHumanFaceSheet";
import { HUMAN_FACE_MOTIONS } from "./HUMAN_FACE_MOTIONS";
import { moveHumanFaceSkin } from "./moveHumanFaceSkin";

/** The distance between the eyes of the sheet's stations, metres. */
const EYES: number = 0.064;

describe("moveHumanFaceSkin", (): void => {
  const sheet: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet();
  const count: number = sheet.region.vertices.length;
  const whole: Float64Array = new Float64Array(count).fill(1);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const targets: Map<string, IAutoMovieMeshMorphTarget> = byName(
    moveHumanFaceSkin({ ...sheet, mobility: whole }, notes),
  );

  test("moves the skin at a stated place by the stated shift", (): void => {
    const row: number = nearest([90 - 0.06 * 64, 1508, 25 + 0.17 * 64]);
    const [forward, up, out] = HUMAN_FACE_MOTIONS.mouthSmile!.shifts.modiolus!;
    // The nearest vertex of the sheet lies up to a millimetre and a half beside the place.
    near(shiftOf("mouthSmileRight", row), [forward * EYES, up * EYES, out * EYES], 0.0006);
  });

  test("moves the left side as the mirror of the right one", (): void => {
    for (const name of ["mouthSmile", "browDown", "mouth"]) {
      const right: IAutoMovieMeshMorphTarget = targets.get(`${name}Right`)!;
      assert.equal(targets.get(`${name}Left`)!.indices!.length, right.indices!.length);
      Array.from(right.indices!).forEach((v: number, n: number): void => {
        const [x, y, z] = [0, 1, 2].map((k: number): number => right.positions[3 * n + k]!) as [number, number, number];
        near(shiftOf(`${name}Left`, twin(v)), [x, y, -z]);
      });
    }
  });

  test("parts the lips where they touch, and moves the corner of the mouth as one", (): void => {
    const upper: number[] = shiftOf("mouthFunnel", sheet.find(1508, 0, 1));
    const lower: number[] = shiftOf("mouthFunnel", sheet.find(1508, 0, -1));
    const { upperEdge, lowerEdge } = HUMAN_FACE_MOTIONS.mouthFunnel!.shifts;
    near(upper, upperEdge!.map((s: number): number => s * EYES));
    near(lower, lowerEdge!.map((s: number): number => s * EYES));
    near(shiftOf("mouthFunnel", sheet.find(1508, 24, 1)), shiftOf("mouthFunnel", sheet.find(1508, 24, -1)), 0.001);
  });

  test("moves a face a tenth as large, to a tenth of the error, by a tenth of the shifts", (): void => {
    const small: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet(0.1);
    const target: IAutoMovieMeshMorphTarget = byName(
      moveHumanFaceSkin({ ...small, mobility: whole }, []),
    ).get("mouthStretchRight")!;
    Array.from(target.indices!).forEach((v: number, n: number): void => {
      near([0, 1, 2].map((k: number): number => target.positions[3 * n + k]! / 0.1), shiftOf("mouthStretchRight", v), 1e-6);
    });
  });

  test("moves a skin so coarse that several places share a vertex", (): void => {
    const rows: number[] = Array.from({ length: count }, (_, v: number): number => v).filter((v: number): boolean => v % 97 === 0);
    const coarse: IAutoMovieMeshMorphTarget[] = moveHumanFaceSkin({
      ...sheet,
      region: { ...sheet.region, vertices: Int32Array.from(rows), lips: new Int8Array(rows.length) },
      mobility: new Float64Array(rows.length).fill(1),
    }, []);
    assert.equal(coarse.length, targets.size);
    for (const { positions } of coarse) assert.ok(Array.from(positions).every(Number.isFinite));
  });

  test("takes places that are one on a face as one and names them", (): void => {
    assert.deepEqual(notes, []);
    const told: IAutoMovieConstructionDiagnostic[] = [];
    // The chin stands at the fold above it.
    const stations = { ...sheet.stations, pogonion: sheet.stations.sublabiale };
    const moved: IAutoMovieMeshMorphTarget[] = moveHumanFaceSkin({ ...sheet, stations, mobility: whole }, told);
    assert.equal(moved.length, targets.size);
    assert.deepEqual(told.map(({ node }): string => node).sort(), ["mouthLowerDownLeft", "mouthLowerDownRight", "mouthRollLower"]);
    for (const { detail } of told) assert.match(detail, /^sublabial and chin are one place/u);
    for (const { positions } of moved) assert.ok(Array.from(positions).every(Number.isFinite));
  });

  test("leaves what the skin may not follow at rest", (): void => {
    const held: Float64Array = Float64Array.from(whole, (_: number, v: number): number => (v % 2 === 0 ? 1 : 0));
    for (const { indices } of moveHumanFaceSkin({ ...sheet, mobility: held }, []))
      assert.ok(Array.from(indices!).every((v: number): boolean => v % 2 === 0));
  });

  function shiftOf(name: string, v: number): number[] {
    const { indices, positions }: IAutoMovieMeshMorphTarget = targets.get(name)!;
    const n: number = Array.from(indices!).indexOf(v);
    return [0, 1, 2].map((k: number): number => (n < 0 ? 0 : positions[3 * n + k]!));
  }

  /** The vertex nearest to a place in millimetres. */
  function nearest(at: readonly number[]): number {
    const far = (v: number): number =>
      Math.hypot(...at.map((p: number, k: number): number => 1000 * sheet.positions[3 * v + k]! - p));
    let found: number = 0;
    for (let v: number = 1; v < count; ++v) if (far(v) < far(found)) found = v;
    return found;
  }

  /** The vertex on the other side of the median plane, on the same lip. */
  function twin(v: number): number {
    const lip: number = sheet.region.lips[v]!;
    return sheet.find(
      1000 * sheet.positions[3 * v + 1]!, -1000 * sheet.positions[3 * v + 2]!,
      lip === 0 ? undefined : lip > 0 ? 1 : -1,
    );
  }
});

function byName(targets: readonly IAutoMovieMeshMorphTarget[]): Map<string, IAutoMovieMeshMorphTarget> {
  return new Map(targets.map((t: IAutoMovieMeshMorphTarget): [string, IAutoMovieMeshMorphTarget] => [t.name, t]));
}

function near(actual: readonly number[], expected: readonly number[], within: number = 1e-9): void {
  actual.forEach((value: number, k: number): void => {
    assert.ok(Math.abs(value - expected[k]!) <= within, `${actual.join(", ")} is not ${expected.join(", ")}`);
  });
}
