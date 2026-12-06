import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanNaturalBend } from "./prepareHumanNaturalBend";
import { preparePoseBones } from "./preparePoseBones";

describe("prepareHumanNaturalBend", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const bones = preparePoseBones(body)(context.entry.pose);
  const head: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.head]!.worldPosition;

  for (const side of ["left", "right"] as const)
    test(`places the ${side} elbow at the natural pole off the shoulder-wrist midpoint`, () => {
      const shoulder: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
      const wrist: IAutoMovieVector3 = {
        x: shoulder.x + (side === "left" ? 0.2 : -0.2),
        y: shoulder.y - 0.3,
        z: shoulder.z + 0.35,
      };
      const pole: IAutoMovieVector3 | null =
        AutoMovieEngineHingedArmSwivel.natural(shoulder, wrist, head);
      assert.ok(pole !== null);
      const elbow: IAutoMovieVector3 | null = prepareHumanNaturalBend(
        context,
        side,
      )(wrist);
      assert.ok(elbow !== null);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(
          Math.abs(
            elbow[axis] - ((shoulder[axis] + wrist[axis]) / 2 + pole[axis]),
          ) < 1e-12,
        );
    });

  test("gives no elbow where the swivel has no natural pole", () => {
    const shoulder: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    assert.equal(
      prepareHumanNaturalBend(context, "left")(shoulder),
      AutoMovieEngineHingedArmSwivel.natural(shoulder, shoulder, head),
    );
  });
});
