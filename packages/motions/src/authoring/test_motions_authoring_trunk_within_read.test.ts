import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * A lean read at its arrival alone keeps the hinge it needed there for the rest
 * of its hold, as a handle gripped and held past the action keeps its pose: the
 * goal is not read again.
 *
 * On a trained m-average performer standing facing +Z, a right-hand goal 0.25 m
 * below the shoulder and 1.1 arm's lengths straight ahead, the lean rising from
 * 0.2 s to 0.6 s and held to 1.4 s, while the posture beneath it backs away
 * from the goal from 0.6 s on:
 *
 * 1. Backing at 0.3 m/s and read through its hold, the hinge at 1.2 s is larger
 *    than at 0.6 s, the goal farther from the shoulder.
 * 2. Read at 0.6 s alone (`read`), the hinge at 0.9 s and at 1.4 s is the one at
 *    0.6 s, and at 0.4 s half of it, the rise's midpoint.
 * 3. Once prepared, its samples from 0 s to 1.4 s read the posture beneath at no
 *    second, its two hinges solved at prepare; read through the hold, its
 *    samples read it only strictly inside the hold.
 * 4. Backing at 2.5 m/s, 2 m away by the hold's end, the goal lies beyond any
 *    hinge there: read through the hold it is refused (`reach` on
 *    `leans[0].goal.target`), read at 0.6 s alone it is admitted.
 */
export async function test_motions_authoring_trunk_within_read(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "hold", fixed: true, length: 1.4 }],
  });
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const shoulder = body.poseResolution.prepareBones(["rightUpperArm"]).map(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const drop: number = 0.25;
  const distance: number = 1.1 * arm;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right" },
    target: {
      type: "world",
      transform: {
        position: AutoMovieEngineVector3.add(shoulder, {
          x: 0,
          y: -drop,
          z: Math.sqrt(distance * distance - drop * drop),
        }),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
  const at: number = 0.6;
  const until: number = 1.4;

  // The lean's modifier, prepared on a posture beneath that backs away from
  // the goal at `speed` from `at`, and every second that posture was read.
  function lean(
    speed: number,
    read: number | undefined,
  ): {
    write: (seconds: number) => number;
    reads: number[];
  } {
    const reads: number[] = [];
    const before: (seconds: number) => IAutoMovieMotionHumanPosture = (
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      reads.push(seconds);
      return {
        ...entry,
        root: {
          ...entry.root,
          z: entry.root.z - speed * Math.max(0, seconds - at),
        },
      };
    };
    const one: IAutoMovieMotionHumanTrunk.IWithinLean = {
      goal,
      start: 0.2,
      time: at,
      holdEnd: until,
      end: until,
      ...(read === undefined ? {} : { readEnd: read }),
    };
    const moving = preparedMotion.part({
      tracks: [
        {
          type: "posture",
          name: "moving",
          slot: 0,
          over: false,
          start: 0,
          end: until,
          channels: ["root"],
          driven: ["root"],
          read: before,
        },
      ],
    });
    const owner = AutoMovieMotionHumanAuthoring.over(context, [moving]);
    const part = AutoMovieMotionHumanTrunk.within(owner, { leans: [one] });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    reads.length = 0;
    return {
      write: (seconds) => evaluate(seconds, [], undefined, entry).pitch - entry.pitch,
      reads,
    };
  }

  const followed = lean(0.3, undefined);
  const arrival: number = followed.write(at);
  TestValidator.predicate(
    "read through its hold, the hinge grows as the body backs away",
    arrival > 0 && followed.write(1.2) > arrival + 1e-6,
  );

  const kept = lean(0.3, at);
  TestValidator.predicate(
    "read at the arrival alone, the hinge holds the arrival's and rises to it",
    nclose(kept.write(at), arrival, 1e-12) &&
      nclose(kept.write(0.9), arrival, 1e-12) &&
      nclose(kept.write(until * (1 - Number.EPSILON)), arrival, 1e-12) &&
      nclose(kept.write(0.4), arrival / 2, 1e-9),
  );

  const seconds: readonly number[] = Array.from(
    { length: 15 },
    (_: unknown, i: number): number => i / 10,
  );
  const quiet = lean(0.3, at);
  for (const s of seconds) quiet.write(s);
  const busy = lean(0.3, undefined);
  for (const s of seconds) busy.write(s);
  TestValidator.predicate(
    "both fitted leans sample without rereading the moving body",
    quiet.reads.length === 0 && busy.reads.length === 0,
  );

  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => lean(2.5, undefined),
  );
  const admitted: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => lean(2.5, at),
  );
  TestValidator.equals(
    "a goal out of reach by the hold's end is refused only when read there",
    [refused?.kind, refused?.axis, admitted],
    ["reach", "leans[0].goal.target", null],
  );
}
