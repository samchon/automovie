import { AutoMovieEngineVector3 } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import type { IBraceHandTargets } from "./prepare-brace-hand-targets/IBraceHandTargets";
import { prepareBraceHandTargets } from "./prepareBraceHandTargets";

describe("prepareBraceHandTargets", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const scope = (kind: IBraceHandTargets["kind"]): IBraceHandTargets => ({
    body,
    m: body.measure,
    kind,
    toward: { x: 0, y: 0, z: 1 },
    left: { x: 1, y: 0, z: 0 },
    AHEAD: 0.5,
    SPREAD: 0.8,
    RECEIVE: 0.1,
    ELBOW_OUT: 20,
  });
  const middle = (kind: IBraceHandTargets["kind"]) => {
    const [left, right] = prepareBraceHandTargets(scope(kind))(posture);
    return { left: left!, right: right!, middle: AutoMovieEngineVector3.prepareLerp(left!.point, right!.point)(0.5) };
  };

  test("spreads the palms out to the shoulders, symmetric about the sternum's line", () => {
    const { left, right } = middle("push");
    assert.equal(left.side, "left");
    assert.equal(right.side, "right");
    const spread: number = 2 * body.measure.shoulderHalfWidth * 0.8;
    assert.ok(vclose(AutoMovieEngineVector3.subtract(left.point, right.point), { x: spread, y: 0, z: 0 }, 1e-12));
  });

  test("lowers the palms to receive a body by the stature's share, at the same reach ahead", () => {
    const braced = middle("push").middle;
    const caught = middle("catchBody").middle;
    assert.ok(vclose(AutoMovieEngineVector3.subtract(caught, braced), { x: 0, y: -0.1 * body.measure.stature, z: 0 }, 1e-12));
  });
});
