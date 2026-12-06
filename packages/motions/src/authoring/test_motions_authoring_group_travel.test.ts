import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
} from "@automovie/interface";
import { AutoMovieMotionHumanGroup } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the public commands for laying out and moving an ensemble.
 *
 * Scenarios:
 *
 * 1. Resolve one performer and formation station per member.
 * 2. Advance two straight queue ranks into their vacated marks.
 * 3. Steer one performer to an unobstructed goal and refuse an empty list.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the formation and queue decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the Group entry with a fixed formation and typed goals.
 * @evidence contracts/development/testing.md#independent-expectations The vacated marks follow from the authored queue, and the unobstructed goal is fixed in world coordinates.
 */
export async function test_motions_authoring_group_travel(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const head = { x: 0, y: 0, z: 0 };
  const follower = { x: 0, y: 0, z: -1 };
  const exit = { x: 0, y: 0, z: 1 };
  const ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble =
    AutoMovieMotionHumanGroup.create({
      id: "ticket",
      seed: "queue",
      count: 2,
      bodies: [body],
      places: [
        { at: head, yaw: 0 },
        { at: follower, yaw: 0 },
      ],
    });
  const formation: IAutoMovieMotionHumanFormation = {
    frame: { kind: "fixed", at: head, heading: 0 },
    blocks: [
      {
        count: 2,
        layout: {
          kind: "line",
          files: 2,
          ranks: 1,
          spacing: { lateral: 1, depth: 1 },
        },
      },
    ],
  };
  const performers = AutoMovieMotionHumanGroup.performers(ensemble);
  const station = AutoMovieMotionHumanGroup.station({
    ensemble,
    formation,
    member: ensemble.members[1]!,
    end: 6,
  });
  TestValidator.predicate(
    "performer marks and station carry member order",
    performers.length === 2 &&
      vclose(performers[1]!.at, follower, 1e-9) &&
      station.slot === 1 && station.end === 6,
  );
  const moves = AutoMovieMotionHumanGroup.queue({
    ensemble,
    exit,
    time: 2,
    delay: 0.5,
  });
  TestValidator.predicate(
    "the next rank waits and then takes the head's mark",
    moves.length === 2 && nclose(moves[0]!.time, 2, 1e-9) &&
      moves[1]!.time > 2.5 && nclose(moves[1]!.facing, 0, 1e-9) &&
      vclose(moves[0]!.path[1]!, exit, 1e-9) &&
      vclose(moves[1]!.path[1]!, head, 1e-9),
  );
  const solo = AutoMovieMotionHumanGroup.create({
    id: "solo",
    seed: "crowd",
    count: 1,
    bodies: [body],
    places: [{ at: head, yaw: 0 }],
  });
  const steered = AutoMovieMotionHumanGroup.crowd({
    ensemble: solo,
    gait: "walk",
    start: 0,
    end: 4,
    goals: [[exit]],
  });
  TestValidator.predicate(
    "one unobstructed member arrives",
    steered.success && steered.trajectories[0]!.arrival !== null,
  );
  const omitted = AutoMovieMotionHumanGroup.crowd({
    ensemble: solo,
    gait: "walk",
    start: 0,
    end: 4,
    goals: [[]],
  });
  TestValidator.predicate(
    "an empty goal list is refused",
    !omitted.success && omitted.axis === "goals",
  );
}
