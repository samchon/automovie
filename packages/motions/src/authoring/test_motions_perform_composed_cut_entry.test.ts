import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Entry carries the outgoing action's joint writes and its open posture.
 *
 * Scenarios:
 *
 * 1. Cut before, at and inside later joint windows on a nonzero film origin.
 * 2. Cut when each window releases, at a collapsed terminal window and after
 *    the predecessor has ended. The open feet and held prop pass on throughout.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the mixed posture and joint writes and their entry boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Places two typed actions through the public performance and reads the second action's entry, the predecessor's authored end and the displayed poses around the cut.
 * @evidence contracts/development/testing.md#independent-expectations The base head angle is 4 degrees. Two overlapping half-open windows add 6 and 3 degrees; the terminal write subtracts 2 degrees at and after the end. Foot goals and the left-hand hold come from the predecessor.
 */
export async function test_motions_perform_composed_cut_entry(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const cup: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cup",
    { affordances: [] },
    { type: "floor", at: { x: 0, y: 0, z: 0.5 }, yaw: 0 },
  );
  const origin: number = 0.5;
  const tolerance: number = 1e-6;
  for (const [at, before, exact] of [
    [0.125, 4, 4],
    [0.25, 4, 13],
    [0.375, 13, 13],
    [0.5, 13, 7],
    [0.75, 7, 4],
    [1, 4, 2],
    [1.25, 2, 2],
  ] as const) {
    const cut: number = origin + at;
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "composed-cut-entry",
        performers: [actor],
        props: [cup],
        composition: AutoMovieMotionHumanChain.subject(actor.subject)
          .play({ name: "lead", template: lead, params: {} })
          .sync({ of: "clock", event: "lead" })
          .play({ name: "stop", template: stop, params: {} })
          .sync({ of: "clock", event: "cut" }).node,
        cues: {
          clock: [
            { name: "lead", time: origin },
            { name: "cut", time: cut },
          ],
        },
      });
    const [outgoing, incoming]: readonly IAutoMovieMotionHumanSegment[] =
      take.segments(actor.subject);
    const entry: IAutoMovieMotionHumanEntryState = incoming!.context.entry;
    const shown: (t: number) => IAutoMoviePose = take.pose(actor.subject);
    // A natural end blends from the outgoing left limit of the terminal step.
    const after: number = at === 1 ? before : exact;
    TestValidator.predicate(
      `displayed entry and authoritative predecessor at ${at} s ${JSON.stringify({
        outgoingEnd: outgoing!.end, localEnd: outgoing!.motion.end, entryTime: entry.time,
        before: head(shown(cut - tolerance)), entry: head(entry.pose),
        after: head(shown(cut + tolerance)), authored: entry.posture.joints.head,
      })}`,
      nclose(outgoing!.motion.end, 1, tolerance) &&
        nclose(outgoing!.end, origin + Math.min(at, 1), tolerance) &&
        nclose(entry.time, cut, tolerance) &&
        nclose(head(shown(cut - tolerance)), before, tolerance) &&
        nclose(head(entry.pose), exact, tolerance) &&
        nclose(head(shown(cut + tolerance)), after, tolerance),
    );
    const initial: IAutoMovieMotionHumanPosture =
      outgoing!.context.entry.posture;
    const { leftLeg, rightLeg } = entry.posture.limbs;
    TestValidator.predicate(
      `open foot goals and held cup at ${at} s`,
      entry.holds.left === "cup" &&
        entry.feet.left.planted &&
        entry.feet.right.planted &&
        leftLeg !== undefined &&
        rightLeg !== undefined &&
        vclose(leftLeg.point, initial.limbs.leftLeg!.point, tolerance) &&
        vclose(rightLeg.point, initial.limbs.rightLeg!.point, tolerance),
    );
    TestValidator.predicate(
      `authored head carries into the open posture at ${at} s`,
      nclose(entry.posture.joints.head![0], exact, tolerance),
    );
  }
}

/* A full authored posture, with head writes placed in subsequent tracks. */
function lead(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases: IAutoMovieMotionHumanPhases<
    "first" | "second" | "third" | "last" | "start" | "end"
  > =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "first", length: 0.25, fixed: true },
        { name: "second", length: 0.25, fixed: true },
        { name: "third", length: 0.25, fixed: true },
        { name: "last", length: 0.25, fixed: true },
      ],
    });
  const initial: IAutoMovieMotionHumanPosture = context.entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...initial,
    joints: { ...initial.joints, head: [4, 0, 0] },
  };
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const terminal: IAutoMovieMotionHumanPreparedPart = add("last", "end", -2);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: {
      ...base,
      tracks: [
        {
          type: "posture",
          name: "base",
          slot: 0,
          over: false,
          start: 0,
          end: phases.end,
          channels: [
            "root",
            "trunk",
            "head",
            "leftLeg",
            "rightLeg",
            "leftArm",
            "rightArm",
            "leftHand",
            "rightHand",
          ],
          driven: ["head"],
          read: (): IAutoMovieMotionHumanPosture => posture,
        },
        { type: "goals", of: "base", slot: 0, start: 0, end: phases.end },
      ],
      holds: [{ side: "left", prop: "cup", start: 0 }],
    },
    parts: [
      add("second", "third", 6),
      add("second", "last", 3),
      {
        ...terminal,
        tracks: terminal.tracks.map(
          (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack => ({
            ...track,
            start: phases.end,
          }),
        ),
      },
    ],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "stop", window: "anytime", blend: 0 }],
    }),
  });

  function add(
    start: "second" | "last",
    end: "third" | "last" | "end",
    flexion: number,
  ): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanPose.add(context, {
      phases,
      start,
      end,
      rise: 0,
      fall: 0,
      angles: { head: [flexion, 0, 0] },
    });
  }
}

/* The next action holds the pose received at the cut. */
function stop(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases: IAutoMovieMotionHumanPhases<"hold" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "hold", length: 0.5, fixed: true }],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: {
      ...base,
      tracks: base.tracks.map(
        (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack =>
          track.type === "joint" ? { ...track, driven: false } : track,
      ),
    },
    parts: [],
  });
}

function head(pose: IAutoMoviePose): number {
  return pose.joints.find(({ bone }) => bone === "head")?.flexion ?? 0;
}
