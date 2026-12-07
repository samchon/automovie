import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { footprintFrame } from "./footprintFrame";

describe("footprintFrame", () => {
  test("places bilateral pattern frames symmetrically at the entry balls and factors the entry foot rotation through heading", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(35);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(heading);

    const left = footprintFrame(context, "left", heading, inverse);
    const right = footprintFrame(context, "right", heading, inverse);
    assert.equal(left.target.type, "world");
    assert.equal(right.target.type, "world");
    if (left.target.type !== "world" || right.target.type !== "world") return;

    assert.equal(left.target.transform.rotation, heading);
    assert.ok(left.target.transform.position.x > 0);
    assert.ok(
      Math.abs(left.target.transform.position.x + right.target.transform.position.x) <= 1e-6,
    );

    // heading * relativeRotation reconstructs the displayed entry foot attitude.
    const reconstructed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      heading,
      left.relativeRotation,
    );
    assert.ok(qclose(reconstructed, context.entry.feet.left.rotation, 1e-9));

    const ownRotation: IAutoMovieQuaternion = context.entry.feet.right.rotation;
    const aligned = footprintFrame(
      context,
      "right",
      ownRotation,
      AutoMovieEngineQuaternion.inverse(ownRotation),
    );
    assert.ok(qclose(aligned.relativeRotation, AutoMovieEngineQuaternion.identity(), 1e-12));
  });
});
