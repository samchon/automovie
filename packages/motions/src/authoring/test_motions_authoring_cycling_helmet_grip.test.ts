import { AutoMovieArchetypeCyclingHelmet } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * The stock cycling helmet's side walls, its `hold` and its `brace`, each
 * accept a power grasp, palm on the wall and fingers up over the dome, by
 * either hand, all five digits closing on the shell: a pick up takes whichever
 * wall is near and the put-on gives the other hand the opposite one.
 *
 * Scenarios:
 *
 * 1. The left and right hands each close all five digits on the `hold` wall.
 * 2. The left and right hands each close all five digits on the `brace` wall.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both hands, both walls and the required closure of all five digits.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public grip on each stock helmet affordance for each hand.
 * @evidence contracts/development/testing.md#independent-expectations Contact with the shell requires a zero gap without penetration for each digit, within 1 micrometre of zero.
 */
export async function test_motions_authoring_cycling_helmet_grip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "helmet",
    AutoMovieArchetypeCyclingHelmet.create({ id: "helmet" }),
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop] },
  );
  for (const site of ["hold", "brace"] as const)
    for (const side of ["left", "right"] as const) {
      const read: ReturnType<typeof AutoMovieMotionHumanGrip.prepareAt> =
        AutoMovieMotionHumanGrip.prepareAt(context, {
          target: { type: "site", entity: "helmet", site },
          side,
        });
      const held: IAutoMovieMotionHumanGrip.IHeld = read(0);
      TestValidator.predicate(
        `the ${side} power grasp closes all five digits on the ${site} wall`,
        (["Thumb", "Index", "Middle", "Ring", "Little"] as const).every(
          (digit): boolean => {
            const gap: number | undefined = held.closure.gaps[digit];
            return gap !== undefined && gap >= 0 && nclose(gap, 0, 1e-6);
          },
        ),
      );
    }
}
