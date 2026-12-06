import { AutoMovieEngineComposition } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Preparation follows the action shown by a dependency read and completes
 * its predecessors. Reading back into an in-progress action sees its placed
 * motion until that action's settled preparation returns.
 *
 * Scenarios:
 *
 * 1. Ann's first action reads Bob's second twice at 2 s. That prepares Bob's
 *    first and second once each, leaving his third for the rest of the walk.
 * 2. Bob's first reads Ann's first at 0.25 s while it is being prepared.
 *    Its placed root is at X = 1 m. Bob's first settles at X = 4 m and his
 *    second adds 3 m. Ann's first reads it and settles at X = 8 m.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names preparation order, repeated demand and readback to an in-progress action.
 * @evidence contracts/development/testing.md#behavioral-verification Builds two public action chains with root reads during settled preparation and compares their callback order and displayed roots.
 * @evidence contracts/development/testing.md#independent-expectations At 2 s Bob has entered b2 but not b3. Bob's back edge reads Ann's provisional 1 m and adds 3 m, b2 adds 3 m again, and Ann adds 1 m to Bob's 7 m.
 */
export async function test_motions_perform_prepare_order(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const prepared: string[] = [];
  const performers: IAutoMovieMotionHumanPerformer[] = [
    {
      subject: "ann",
      body,
      at: { x: 1, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    },
    {
      subject: "bob",
      body,
      at: { x: 2, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    },
  ];

  function action(
    name: string,
    position?: (context: IAutoMovieMotionHumanActionContext) => number,
  ): IAutoMovieMotionHumanPlaying {
    return {
      name,
      params: {},
      template(
        context: IAutoMovieMotionHumanActionContext,
      ): IAutoMovieMotionHumanPrepared {
        if (context.settled === true) prepared.push(name);
        const start = context.entry.posture;
        const x: number =
          context.settled === true && position !== undefined
            ? position(context)
            : start.root.x;
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "held", length: 1.25, fixed: true, event: false }],
        });
        const base = prepareHumanPlan({
          end: phases.end,
          events: [],
          contacts: [],
          posture: () => ({ ...start, root: { ...start.root, x } }),
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base,
          parts: [],
        });
      },
    };
  }

  const ann = AutoMovieMotionHumanChain.subject("ann")
    .play(
      action("a1", (context): number => {
        const bob = context.performer("bob").root;
        const first: number = bob(2).position.x;
        TestValidator.predicate(
          "the repeated read agrees",
          nclose(bob(2).position.x, first),
        );
        return first + 1;
      }),
    )
    .play(action("a2"));
  const bob = AutoMovieMotionHumanChain.subject("bob")
    .play(
      action("b1", (context): number =>
        context.performer("ann").root(0.25).position.x + 3,
      ),
    )
    .play(
      action("b2", (context): number =>
        context.performer("bob").root(0.25).position.x + 3,
      ),
    )
    .play(action("b3"));
  const film = new AutoMovieMotionHumanPerformance({
    seed: "prepare-order",
    performers,
    composition: AutoMovieEngineComposition.parallel(ann, bob),
  });

  TestValidator.equals("each action is prepared once", prepared, [
    "a1",
    "b1",
    "b2",
    "a2",
    "b3",
  ]);
  TestValidator.predicate(
    "the cycle reads the placed root and the dependent reads the settled root",
    nclose(film.posture("bob")(0.5).root.x, 4) &&
      nclose(film.posture("bob")(2).root.x, 7) &&
      nclose(film.posture("ann")(0.5).root.x, 8),
  );
}
