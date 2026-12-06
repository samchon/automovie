import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrowd,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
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
 * Pins the tracks and shoulder envelope of a walking group.
 *
 * Scenarios:
 *
 * 1. Two side-by-side members keep their marks under the same displacement.
 * 2. The two motion stations place the displayed feet at distinct finish marks.
 * 3. An obstruction on the outer member's mark, intersecting group marks, and
 *    a duplicate member each give a refusal at the owning command.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the distinct station and refusal paths.
 * @evidence contracts/development/testing.md#behavioral-verification Steers through the public group command and resolves the prepared travel's displayed ankles.
 * @evidence contracts/development/testing.md#independent-expectations The authored lateral spacing fixes both tracks' difference and lets a short post obstruct only the outer mark.
 */
export async function test_motions_authoring_group_crowd_contact(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const start: number = 2;
  const marks: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ];
  const input: IAutoMovieMotionHumanEnsemble.IInput = {
    id: "together",
    seed: "promenade",
    count: 2,
    bodies: [body],
    places: marks.map((at) => ({ at, yaw: 0 })),
  };
  const request: IAutoMovieMotionHumanGroup.ICrowd = {
    ensemble: AutoMovieMotionHumanGroup.create(input),
    groups: [{ index: 0, members: [0, 1] }],
    goals: marks.map(({ x, y }) => [{ x, y, z: 2.5 }]),
    gait: "walk",
    start,
    end: 9,
  };
  const result: IAutoMovieMotionHumanGroup.ICrowdResult = AutoMovieMotionHumanGroup.crowd(
    request,
  );
  if (!result.success) throw new Error(result.reason);
  const [first, second] = result.trajectories;
  TestValidator.predicate("the grouped travel preserves distinct member marks",
    first!.frame.samples.length === second!.frame.samples.length &&
    first!.arrival !== null && second!.arrival === first!.arrival &&
    first!.frame.samples.every(({ time, x, y, z }, i): boolean => {
      const next = second!.frame.samples[i]!;
      return next.time === time && vclose(next, { x: x + 2, y, z }, 1e-9);
    }),
  );
  for (const member of request.ensemble.members)
    displayMemberEnd(member, result.trajectories[member.index]!, start);

  const obstruction: IAutoMovieMotionHumanGroup.ICrowdResult = AutoMovieMotionHumanGroup.crowd(
    {
      ...request,
      obstacles: [
        {
          subject: "post",
          bottom: 0,
          top: 2,
          footprint: [
            { x: 1.95, y: 0, z: -0.05 },
            { x: 2.05, y: 0, z: -0.05 },
            { x: 2.05, y: 0, z: 0.05 },
            { x: 1.95, y: 0, z: 0.05 },
          ],
        },
      ],
    },
  );
  TestValidator.predicate("the shoulder envelope includes the outer mark",
    !obstruction.success && obstruction.kind === "participant" &&
    obstruction.axis === "crowd" && obstruction.value === "post",
  );
  const overlap: IAutoMovieMotionHumanGroup.ICrowdResult = AutoMovieMotionHumanGroup.crowd(
    {
      ...request,
      ensemble: AutoMovieMotionHumanGroup.create({
        ...input,
        places: marks.map(() => ({ at: marks[0]!, yaw: 0 })),
      }),
    },
  );
  TestValidator.predicate(
    "group travel refuses intersecting opening marks",
    !overlap.success && overlap.kind === "participant" && overlap.axis === "crowd",
  );
  const duplicate: IAutoMovieMotionHumanGroup.ICrowdResult = AutoMovieMotionHumanGroup.crowd(
    {
      ...request,
      groups: [{ index: 0, members: [0, 0] }],
    },
  );
  TestValidator.predicate(
    "each member is assigned to one group once",
    !duplicate.success && duplicate.kind === "parameter" && duplicate.axis === "groups[0].members",
  );
}

/** Check one group frame through the same prepared travel the caller displays. */
function displayMemberEnd(
  member: IAutoMovieMotionHumanEnsemble.IMember,
  trajectory: IAutoMovieMotionHumanCrowd.ITrajectory,
  start: number,
): void {
  const context = motionActionContext(
    member.body,
    {},
    {
      offset: start,
      at: member.place.at,
      yaw: member.place.yaw,
      subject: member.subject,
    },
  );
  const { frame } = trajectory;
  const finish = frame.samples.at(-1)!;
  const route: IAutoMovieMotionHumanBase.IRoute = {
    target: {
      type: "world",
      transform: { position: finish, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    station: {
      slot: 0,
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
    },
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
  const read = AutoMovieMotionHumanEvaluator.prepareRead(member.body, motion);
  const { bones } = motionActionContext.prepareDisplay(member.body)(
    read((duration + motion.end) / 2, [], undefined, context.entry.posture),
  );
  const left: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const right: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  TestValidator.predicate(`${member.subject} displays its own finish mark`,
    nclose((left.x + right.x) / 2, finish.x, tolerance) &&
    nclose((left.z + right.z) / 2, finish.z, tolerance),
  );
}
