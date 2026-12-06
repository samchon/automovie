import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareStroke } from "./prepareStroke";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareStroke", () => {
  test("refuses non-positive stroke duration", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const solve = prepareStroke(body, { surface: 5 });
    const rest: IAutoMovieResolvedBones = body.poseResolution
      .prepareBones()
      .map({ skeleton: body.skeleton.id, root: null, joints: [] });
    for (const duration of [0, -0.5])
      assert.throws(
        () =>
          solve({
            duration,
            direction: { x: 0, y: 0, z: 1 },
            bonesAt: (): IAutoMovieResolvedBones => rest,
          }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "duration",
      );
  });

  test("produces zero travel for a motionless submerged body and positive travel for a backward sweep", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const solve = prepareStroke(body, { surface: 5, density: 1000 });
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    const rest: IAutoMovieResolvedBones = body.poseResolution
      .prepareBones()
      .map(pose);

    const still = solve({
      duration: 1,
      direction: { x: 0, y: 0, z: 1 },
      bonesAt: (): IAutoMovieResolvedBones => rest,
    });
    assert.ok(nclose(still.at(1).x[0]!, 0, 1e-12));
    assert.ok(nclose(still.at(1).x[1]!, 0, 1e-12));

    // Smooth backward sweep along -Z (zero velocity at t = 0 and t = 1) drives +Z travel.
    const swept = solve({
      duration: 1,
      direction: { x: 0, y: 0, z: 1 },
      bonesAt: (t: number): IAutoMovieResolvedBones => {
        const dz: number = -0.4 * (0.5 - 0.5 * Math.cos(Math.PI * t));
        return rest.map(
          (bone: IAutoMovieResolvedBone | undefined): IAutoMovieResolvedBone | undefined =>
            bone === undefined
              ? undefined
              : {
                  ...bone,
                  worldPosition: {
                    x: bone.worldPosition.x,
                    y: bone.worldPosition.y,
                    z: bone.worldPosition.z + dz,
                  },
                },
        );
      },
    });
    assert.ok(swept.at(1).x[0]! > 0);
    assert.ok(swept.at(0.5).x[1]! > 0);
  });
});
