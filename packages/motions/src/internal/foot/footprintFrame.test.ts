import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { entryFootPoint } from "./entryFootPoint";
import { footprintFrame } from "./footprintFrame";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("frames the pattern on the entry ball, turned to the heading", () => {
  const heading = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
  const frame = footprintFrame(context, "left", heading, AutoMovieEngineQuaternion.inverse(heading));
  assert.ok(frame.target.type === "world");
  assert.deepEqual(frame.target.transform.position, entryFootPoint(context, "left", "ball"));
  assert.equal(frame.target.transform.rotation, heading);
});

test("keeps the entry foot's rotation relative to the heading", () => {
  const rotation = context.entry.feet.right.rotation;
  const frame = footprintFrame(context, "right", rotation, AutoMovieEngineQuaternion.inverse(rotation));
  assert.ok(qclose(frame.relativeRotation, AutoMovieEngineQuaternion.identity(), 1e-12));
});
