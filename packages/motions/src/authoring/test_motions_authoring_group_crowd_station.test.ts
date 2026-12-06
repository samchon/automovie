import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanGroup,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the handoff from calm crowd steering to displayed human travel.
 *
 * Scenarios:
 *
 * 1. Two walkers take parallel paths from a nonzero film second. Their crowd
 *    frames preserve member order and each walker arrives.
 * 2. A station on the first frame sets the displayed finishing mark. Both
 *    feet stay fixed through the rest phase.
 * 3. Calm steering refuses overlapping members. Panic requires an authored
 *    response even when the marks and goals are admissible.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the film-clock handoff, displayed landing, and two refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Feeds the public group command's trajectory into the public station and travel commands and resolves displayed feet by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The parallel authored marks fix the frame order and lateral coordinates, the station's last sample fixes the finishing mark, and the authored rest requires both closing plants.
 */
export async function test_motions_authoring_group_crowd_station(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const start: number = 2;
  const end: number = 9;
  const marks: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ];
  const input: IAutoMovieMotionHumanEnsemble.IInput = {
    id: "walkers",
    seed: "parallel",
    count: 2,
    bodies: [body],
  };
  const request: IAutoMovieMotionHumanGroup.ICrowd = {
    ensemble: AutoMovieMotionHumanGroup.create({
      ...input,
      places: marks.map((at) => ({ at, yaw: 0 })),
    }),
    gait: "walk",
    start,
    end,
    goals: marks.map(({ x, y }) => [{ x, y, z: 2 }]),
  };
  const crowd: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd(request);
  if (!crowd.success) throw new Error(crowd.reason);
  TestValidator.predicate(
    "both members arrive in their own lanes on the film clock",
    crowd.trajectories.length === marks.length &&
      crowd.trajectories.every(
        ({ frame, arrival }, i): boolean =>
          arrival !== null &&
          arrival > start &&
          arrival <= end &&
          frame.samples[0]?.time === start &&
          frame.samples.at(-1)?.time === end &&
          frame.samples.every((sample) => nclose(sample.x, marks[i]!.x, 1e-9)),
      ),
  );

  const { frame } = crowd.trajectories[0]!;
  const finish = frame.samples.at(-1)!;
  const member = request.ensemble.members[0]!;
  const context = motionActionContext(
    body,
    {},
    {
      offset: start,
      at: member.place.at,
      yaw: member.place.yaw,
      subject: member.subject,
    },
  );
  const route: IAutoMovieMotionHumanBase.IRoute = {
    target: {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: 4 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    station: AutoMovieMotionHumanGroup.station({
      ensemble: request.ensemble,
      member,
      formation: {
        frame,
        blocks: [
          {
            count: 1,
            layout: {
              kind: "line",
              files: 1,
              ranks: 1,
              spacing: { lateral: 1, depth: 1 },
            },
          },
        ],
      },
    }),
  };
  const { duration } = AutoMovieMotionHumanBase.route(context, route);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "walk", length: duration, fixed: true },
      { name: "rest", length: 0.5, still: true },
    ],
  });
  const base = AutoMovieMotionHumanBase.travel(context, {
    ...route,
    phases,
    start: "walk",
    end: "rest",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = motionActionContext.prepareDisplay(body);
  const settled: number = (duration + motion.end) / 2;
  const { bones }: { bones: IAutoMovieResolvedBones } = display(
    read(settled, [], undefined, context.entry.posture),
  );
  const left: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const right: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  TestValidator.predicate(
    "the displayed ankles finish at the station mark",
    nclose((left.x + right.x) / 2, finish.x, tolerance) &&
      nclose((left.z + right.z) / 2, finish.z, tolerance),
  );
  const later: number = (settled + motion.end) / 2;
  const { bones: laterBones } = display(
    read(later, [], undefined, context.entry.posture),
  );
  const share: number = settled / motion.end;
  for (const part of ["leftFoot", "rightFoot"] as const) {
    const index: number = AutoMovieEngineBoneIndex[part];
    TestValidator.predicate(
      `the ${part} ground plant continues through the rest`,
      motion.contacts.some(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.part === part &&
          contact.kind === "plant" &&
          contact.support.kind === "ground" &&
          contact.start <= share &&
          contact.end === 1,
      ) &&
        vclose(
          bones[index]!.worldPosition,
          laterBones[index]!.worldPosition,
          AutoMovieEngineFilmTolerance.SLIP,
        ),
    );
  }

  const overlap: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd({
      ...request,
      mood: "calm",
      ensemble: AutoMovieMotionHumanGroup.create({
        ...input,
        places: [
          { at: marks[0]!, yaw: 0 },
          { at: { x: 0.05, y: 0, z: 0 }, yaw: 0 },
        ],
      }),
    });
  TestValidator.predicate(
    "calm crowd travel refuses overlapping members",
    !overlap.success &&
      overlap.kind === "participant" &&
      overlap.axis === "crowd",
  );
  const unconfigured: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd({ ...request, mood: "panic" });
  TestValidator.predicate(
    "panic without a pressure law is refused",
    !unconfigured.success &&
      unconfigured.kind === "parameter" &&
      unconfigured.axis === "mood",
  );
}
