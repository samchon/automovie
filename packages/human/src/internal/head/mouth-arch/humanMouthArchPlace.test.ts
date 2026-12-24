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

function place(
  crowns: readonly IAutoMovieHumanMouthPrior.ITooth[], notes: IAutoMovieConstructionDiagnostic[],
): IAutoMovieHumanToothPlacement[] {
  return humanMouthArchPlace(
    crowns, humanMouthArch(HUMAN_MOUTH_PRIOR_UPPER, HUMAN_MOUTH_PRIOR_INTERMOLAR), 0, 0, [0, 0], 0, 0, "upper", notes,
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
