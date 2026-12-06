import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Sampling a prepared action with no holds performs no carry work.
 *
 * Scenarios:
 *
 * 1. Two samples of a placed action with empty custody return no carried fits
 *    and make no requests for the motion's contacts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the empty custody, the returned fits and the sampling-time demand.
 * @evidence contracts/development/testing.md#behavioral-verification Places a one-second prepared action without props. The fixture counts reads of its contacts getter and of the list retained by the placed motion, then samples the composed action at two interior seconds.
 * @evidence contracts/development/testing.md#independent-expectations With no holds, neither arm needs a carry fit. Advancing time alone must leave both preparation-time read counts fixed.
 */
export async function test_motions_perform_carry_demand(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let getterReads: number = 0;
  let listReads: number = 0;
  // Placement copies the getter's value into the placed motion. Observing the
  // returned list also catches a reader reopening the contacts after placement.
  const empty: IAutoMovieMotionHumanPreparedContact[] = [];
  const contacts: IAutoMovieMotionHumanPreparedContact[] = new Proxy(empty, {
    get(target, field, receiver): unknown {
      ++listReads;
      return Reflect.get(target, field, receiver);
    },
  });
  const motion: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.of([]),
    get contacts(): IAutoMovieMotionHumanPreparedContact[] {
      ++getterReads;
      return contacts;
    },
  };
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "carry-demand",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "wait",
        params: {},
        template: (): IAutoMovieMotionHumanPrepared => motion,
      }).node,
    });
  const segment: IAutoMovieMotionHumanSegment = take.segments("actor")[0]!;
  TestValidator.predicate(
    "preparation used and retained the observed contacts",
    getterReads > 0 && listReads > 0 && segment.motion.contacts === contacts,
  );
  const preparedGetterReads: number = getterReads;
  const preparedListReads: number = listReads;
  TestValidator.equals(
    "neither arm has a carried fit",
    [
      segment.composed.leaf(0.5).fits.carried,
      segment.composed.leaf(0.75).fits.carried,
    ],
    [{}, {}],
  );
  TestValidator.equals(
    "sampling does not reopen the contact getter",
    getterReads,
    preparedGetterReads,
  );
  TestValidator.equals(
    "sampling does not inspect the contact list",
    listReads,
    preparedListReads,
  );
}
