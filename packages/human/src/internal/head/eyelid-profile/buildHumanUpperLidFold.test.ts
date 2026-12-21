import { AutoMovieGeometryLoftRelief } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanF1JointsAxisFloor } from "../../kinematics/f1-joints/humanF1JointsAxisFloor";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { HUMAN_F1_EYE_PARAMS } from "../HUMAN_F1_EYE_PARAMS";
import { buildHumanUpperLidFold } from "./buildHumanUpperLidFold";

test("the paired upper fold follows the eye datum and leaves the lash line clear", () => {
  const folds = HUMAN_F1_TRUNK.reliefs!;
  const left = folds.find((r) => r.name === "trunk.upperLid")!;
  const right = folds.find((r) => r.name === "trunk.upperLid.twin")!;
  const eye = humanF1PlacementFrame("eye").origin[1] - humanF1JointsAxisFloor[1];
  const port = HUMAN_F1_EYE_PARAMS.eyelidPort;
  const thickness = port.marginShelf!.upperMarginThicknessMm;
  const raised = buildHumanUpperLidFold(
    port.hostArches, eye + 2, [0.185, 0.41], thickness, left.axis,
  );
  const lash = eye + Math.max(...port.hostArches.upper.map((p) => p[1]));
  const centre = (left.phases.start + left.phases.end) / 2;
  const jet = AutoMovieGeometryLoftRelief.jet;
  assert.ok(left.axis[0] < 0 && right.axis[0] < 0);
  assert.equal(jet(left, lash, centre)[0], 0);
  const peak = jet(left, lash + 2 * thickness, centre)[0]!;
  assert.ok(peak > thickness / 2 && peak < thickness);
  for (const s of [lash, lash + thickness, lash + 2 * thickness])
    for (const t of [left.phases.start, 0.24, centre, 0.36, left.phases.end]) {
      const depth = jet(left, s, t)[0]!;
      assert.ok(Math.abs(depth - jet(right, s, -t)[0]!) < 1e-10);
      assert.ok(Math.abs(depth - jet(raised, s + 2, t)[0]!) < 1e-10);
    }
});
