import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { placeHumanTestHand } from "../../test/hand/placeHumanTestHand";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanHandBonesCrease } from "./humanHandBonesCrease";

test.each(Object.entries(HUMAN_TEST_PEOPLE))("the palm of the %s ends at its crease on the first phalanx", (_name, { params }): void => {
  const { limbs: { arms }, measures: { sex } } = humanBodyLawPrepareSources(params);
  const wrist: AutoMovieVector3Tuple = [0, 0, 0];
  for (const side of ["left", "right"] as const) {
    const [mcp, pip] = placeHumanTestHand(wrist, arms[side], sex).fingers.Middle.centres;
    assert.ok(mcp && pip);
    const crease: AutoMovieVector3Tuple = humanHandBonesCrease(wrist, mcp, pip, arms[side].palm);
    // The palm is taken from stylion along the straightened path.
    const path: number = HUMAN_ARM_BONES_STYLION_WRIST + distance(wrist, mcp) + distance(mcp, crease);
    assert.ok(nclose(path, arms[side].palm, 1e-9), `${side}: ${path}`);
    assert.ok(nclose(distance(mcp, crease) + distance(crease, pip), distance(mcp, pip), 1e-9), `${side} on the bone`);
  }
});

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
