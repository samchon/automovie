import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { footwearEntryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/footwearEntryFixture";

/**
 * Refuse a shell whose heel seat does not lie below the opening.
 *
 * Scenarios:
 * 1. Begin seated with a displayed grip, then move only the heel seat above
 *    the opening. Refuse before requesting the shoe's entry pose.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identify the incompatible shell geometry and the operation it prevents.
 * @evidence contracts/development/testing.md#behavioral-verification Use the public clock measurement and observe whether it reads the posed shell.
 * @evidence contracts/development/testing.md#independent-expectations Place the heel site above the template shoe's actual opening without changing its grip or support.
 */
export async function test_motions_authoring_footwear_refuses_shallow_shell(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { entry, shoe } = footwearEntryFixture(body);
  const opening = shoe.affordances!.find(({ id }) => id === "opening")!;
  const malformed: IAutoMovieMotionHumanProp = {
    ...shoe,
    affordances: shoe.affordances!.map((site) =>
      site.id !== "wear"
        ? site
        : {
            ...site,
            frame: {
              ...site.frame,
              translation: {
                ...site.frame.translation,
                y: opening.frame.translation.y + opening.height!,
              },
            },
          },
    ),
  };
  let frames: number = 0;
  const context: IAutoMovieMotionHumanActionContext = {
    ...entry,
    prop: (subject): IAutoMovieMotionHumanPropReader => {
      const reader: IAutoMovieMotionHumanPropReader = entry.prop(subject);
      return {
        ...reader,
        prop: malformed,
        frame: (second): IAutoMovieRigidTransform => {
          ++frames;
          return reader.frame(second);
        },
      };
    },
  };
  assert.throws(
    () =>
      AutoMovieMotionHumanReach.measureThread(context, {
        limb: "rightLeg",
        garment: shoe.subject,
        opening: "opening",
        held: { hand: "left", site: "hold" },
      }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "opening" &&
      error.value === "opening" &&
      error.reason.includes("heel seat"),
  );
  assert.equal(frames, 0);
}
