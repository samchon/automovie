import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareFinDrag } from "./prepareFinDrag";

async function standingBones(): Promise<IAutoMovieResolvedBones> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3, eps: number): boolean {
  return nclose(a.x, b.x, eps) && nclose(a.y, b.y, eps) && nclose(a.z, b.z, eps);
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
/** A velocity mostly downward, across a standing body's soles. */
const DOWN: IAutoMovieVector3 = { x: 0.1, y: -1, z: 0.2 };

describe("prepareFinDrag", () => {
  test("adds nothing for bare feet", async () => {
    const bones: IAutoMovieResolvedBones = await standingBones();
    for (const fins of [undefined, 0])
      assert.ok(near(prepareFinDrag({ surface: 50, fins })(bones, DOWN), ZERO, 0));
  });

  test("adds nothing for finned feet above the surface", async () => {
    const bones: IAutoMovieResolvedBones = await standingBones();
    assert.ok(near(prepareFinDrag({ surface: -50, fins: 0.1 })(bones, DOWN), ZERO, 0));
  });

  test("opposes a submerged fin's motion, odd and quadratic in the velocity", async () => {
    const bones: IAutoMovieResolvedBones = await standingBones();
    const drag = prepareFinDrag({ surface: 50, fins: 0.1 });
    const once: IAutoMovieVector3 = drag(bones, DOWN);
    const dot: number = once.x * DOWN.x + once.y * DOWN.y + once.z * DOWN.z;
    assert.ok(dot < 0);
    const twice: IAutoMovieVector3 = drag(bones, { x: 2 * DOWN.x, y: 2 * DOWN.y, z: 2 * DOWN.z });
    assert.ok(near(twice, { x: 4 * once.x, y: 4 * once.y, z: 4 * once.z }, 1e-9));
    const back: IAutoMovieVector3 = drag(bones, { x: -DOWN.x, y: -DOWN.y, z: -DOWN.z });
    assert.ok(near(back, { x: -once.x, y: -once.y, z: -once.z }, 1e-12));
  });

  test("scales with the blade area and the water's density", async () => {
    const bones: IAutoMovieResolvedBones = await standingBones();
    const base: IAutoMovieVector3 = prepareFinDrag({ surface: 50, fins: 0.1, density: 1000 })(bones, DOWN);
    const wide: IAutoMovieVector3 = prepareFinDrag({ surface: 50, fins: 0.3, density: 1000 })(bones, DOWN);
    const dense: IAutoMovieVector3 = prepareFinDrag({ surface: 50, fins: 0.1, density: 2000 })(bones, DOWN);
    assert.ok(near(wide, { x: 3 * base.x, y: 3 * base.y, z: 3 * base.z }, 1e-9));
    assert.ok(near(dense, { x: 2 * base.x, y: 2 * base.y, z: 2 * base.z }, 1e-9));
  });
});
