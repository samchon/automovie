import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureFrameBody } from "./humanTrunkFeatureFrameBody";
import { humanTrunkFeatureFrameCreate } from "./humanTrunkFeatureFrameCreate";
import { humanTrunkFeatureFrameMirror } from "./humanTrunkFeatureFrameMirror";

test("Mirrored feature frame reflects its points across the median plane", () => {
  const left: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [-100, 860, 80],
    [-0.8, -0.2, 0.5],
  );
  const right: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    humanTrunkFeatureFrameMirror(left);
  // A local point (u, v, w) on the left maps to the mirror of the right's.
  const p: AutoMovieVector3Tuple = humanTrunkFeatureFrameBody(left, 7, -3, 11);
  const q: AutoMovieVector3Tuple = humanTrunkFeatureFrameBody(right, -7, -3, 11);
  for (const [k, v] of [p[0], p[1], -p[2]].entries()) assert.ok(Math.abs(q[k]! - v) < 1e-12);
});

test("Mirrored feature frame stays right-handed", () => {
  const right: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameMirror(
    humanTrunkFeatureFrameCreate([0, 0, 50], [0.3, 0.1, 0.9]),
  );
  const { axis: a, up: u, lateral: l } = right;
  const cross: AutoMovieVector3Tuple = [
    a[1] * u[2] - a[2] * u[1],
    a[2] * u[0] - a[0] * u[2],
    a[0] * u[1] - a[1] * u[0],
  ];
  for (let k: number = 0; k < 3; k++) assert.ok(Math.abs(cross[k]! - l[k]!) < 1e-15);
  assert.equal(right.origin[2], -50);
});
