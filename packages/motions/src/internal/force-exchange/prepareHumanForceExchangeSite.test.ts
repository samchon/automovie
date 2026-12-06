import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixture } from "../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { prepareHumanForceExchangeSite } from "./prepareHumanForceExchangeSite";

/** A half turn about +Y: (x, y, z) goes to (-x, y, -z). */
const HALF: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };

/** Bones placed at (1, 2, 3), half turned, for the named bones only. */
function bones(...names: AutoMovieHumanoidBone[]): (IAutoMovieResolvedBone | undefined)[] {
  const out: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of names)
    out[AutoMovieEngineBoneIndex[bone]] = {
      bone,
      localRotation: HALF,
      worldPosition: { x: 1, y: 2, z: 3 },
      worldRotation: HALF,
    };
  return out;
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12 && Math.abs(a.z - b.z) <= 1e-12;
}

test("carries a bone-local point by the displayed bone's frame", async () => {
  const { surfaces } = await humanFixture("m-average");
  const site = prepareHumanForceExchangeSite({ surfaces }, {
    type: "bone",
    bone: "rightLowerArm",
    point: { x: 0.1, y: 0.05, z: 0.2 },
  });
  assert.ok(near(site(bones("rightLowerArm")), { x: 0.9, y: 2.05, z: 2.8 }));
});

test("reads a named region on the bone its surface frame names", async () => {
  const { surfaces } = await humanFixture("m-average");
  const region = surfaces.regions.sternum;
  const point = prepareHumanForceExchangeSite({ surfaces }, { type: "region", region: "sternum" })(
    bones(region.bone),
  );
  // The region's bone-local point, half turned and placed at the bone.
  assert.ok(near(point, { x: 1 - region.point.x, y: 2 + region.point.y, z: 3 - region.point.z }));
});
