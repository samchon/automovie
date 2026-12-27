import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanMouthPrior,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MOUTH_PRIOR_INTERMOLAR } from "../mouth-prior/HUMAN_MOUTH_PRIOR_INTERMOLAR";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import { humanMouthArch } from "./humanMouthArch";
import { humanMouthArchPlace } from "./humanMouthArchPlace";

/** Millimetres. */
const ACCURACY: number = 0.03;

function place(
  crowns: readonly IAutoMovieHumanMouthPrior.ITooth[], notes: IAutoMovieConstructionDiagnostic[],
): IAutoMovieHumanToothPlacement[] {
  return humanMouthArchPlace(
    { right: crowns, left: crowns }, humanMouthArch(HUMAN_MOUTH_PRIOR_UPPER, HUMAN_MOUTH_PRIOR_INTERMOLAR, ACCURACY),
    0, 0, [0, 0], 0, 0, "upper", ACCURACY, notes,
  );
}

test("a crown without room between its neighbours keeps its widths and is named on both sides", (): void => {
  const none: IAutoMovieConstructionDiagnostic[] = [];
  const usual: IAutoMovieHumanToothPlacement[] = place(HUMAN_MOUTH_PRIOR_UPPER, none);
  assert.deepEqual(none, []);
  // The planes of a turning arch close behind a crown, so a deep one leaves them.
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const deep: IAutoMovieHumanToothPlacement[] = place(
    HUMAN_MOUTH_PRIOR_UPPER.map((tooth) => tooth.name === "canine" ? { ...tooth, depth: 200 } : tooth), notes,
  );
  assert.deepEqual(notes.map(({ detail }) => /upper\.(?:left|right)\.canine/u.exec(detail)?.[0]), [
    "upper.right.canine", "upper.left.canine",
  ]);
  assert.equal(deep.length, usual.length);
  deep.forEach((tooth, i) => {
    if (tooth.crown.name !== "canine") return assert.deepEqual(tooth, usual[i]);
    const canine: IAutoMovieHumanMouthPrior.ITooth = HUMAN_MOUTH_PRIOR_UPPER.find(({ name }) => name === "canine")!;
    assert.deepEqual([tooth.crown.width, tooth.crown.neck], [canine.width, canine.neck]);
  });
});

test("a row of twenty equal cones is built as any other row", (): void => {
  const cones: IAutoMovieHumanMouthPrior.ITooth[] = Array.from({ length: 10 }, (_, i): IAutoMovieHumanMouthPrior.ITooth => ({
    name: `cone${i}`, kind: "canine", width: 5, depth: 5, height: 12, neck: 5,
  }));
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const row: IAutoMovieHumanToothPlacement[] = humanMouthArchPlace(
    { right: cones, left: cones }, humanMouthArch(cones, 50, ACCURACY), 0, 0, [0, 3], 0, 0, "upper", ACCURACY, notes,
  );
  assert.deepEqual(notes, []);
  assert.equal(new Set(row.map(({ name }) => name)).size, 20);
  row.forEach(({ neck, axis, crown }, i) => {
    // All tips lie on the plane of the bite, and the left side mirrors the right one.
    assert.ok(Math.abs(neck[1] + crown.height * axis[1] - 3) < 1e-9);
    const { neck: other } = row[(i + 10) % 20]!;
    assert.ok(Math.abs(neck[0] - other[0]) < 1e-9 && Math.abs(neck[2] + other[2]) < 1e-9);
    // Each cone stands farther back than the one before it.
    if (i % 10 > 0) assert.ok(neck[0] < row[i - 1]!.neck[0]);
  });
});

test("each side stands on its own crowns", (): void => {
  const arch = humanMouthArch(HUMAN_MOUTH_PRIOR_UPPER, HUMAN_MOUTH_PRIOR_INTERMOLAR, ACCURACY);
  const put = (left: readonly IAutoMovieHumanMouthPrior.ITooth[]): IAutoMovieHumanToothPlacement[] =>
    humanMouthArchPlace({ right: HUMAN_MOUTH_PRIOR_UPPER, left }, arch, 0, 0, [0, 0], 0, 0, "upper", ACCURACY);
  const usual: IAutoMovieHumanToothPlacement[] = put(HUMAN_MOUTH_PRIOR_UPPER);
  const own: IAutoMovieHumanToothPlacement[] =
    put(HUMAN_MOUTH_PRIOR_UPPER.map((tooth) => tooth.name === "centralIncisor" ? { ...tooth, turn: 30 } : tooth));
  own.forEach((tooth, i) => {
    if (tooth.name !== "upper.left.centralIncisor") return assert.deepEqual(tooth, usual[i]);
    // The end at the midline, against `along`, comes forward by half of its distance.
    assert.ok(Math.abs(usual[i]!.along[0] * AutoMovieGeometryMath.cos(Math.PI / 6) - usual[i]!.out[0] / 2 - tooth.along[0]) < 1e-12);
    assert.ok(tooth.along[0] < usual[i]!.along[0]);
  });
});
