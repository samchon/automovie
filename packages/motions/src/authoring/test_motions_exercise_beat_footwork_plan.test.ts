import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBone,
  IAutoMovieScheduleCue,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Compose a two-count step-touch from the public beat and footfall commands.
 *
 * Scenarios:
 *
 * 1. A 120 BPM tempo lands the two feet on action seconds 0.5 and 1.
 * 2. An exact score lands on the same first beat and stretches the second to
 *    1.25 seconds. The score includes an earlier cue and a non-beat marker.
 * 3. Each foot stops bearing at its named departure and bears again at its
 *    landing. A departure equal to the landing refuses where the preceding
 *    half-beat departure is admitted.
 */
export async function test_motions_exercise_beat_footwork_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const cues: readonly IAutoMovieScheduleCue[] = [
    { name: "beat", time: 9.75 },
    { name: "beat", time: 10.5 },
    { name: "accent", time: 10.75 },
    { name: "beat", time: 11.25 },
  ];
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}, { offset: 10 }),
    cue: (): readonly IAutoMovieScheduleCue[] => cues,
  };

  for (const row of ROWS) {
    const score: readonly number[] = AutoMovieMotionHumanPhases.beats(context, {
      source: row.source,
      count: 2,
    }).beats;
    const first: number = score[0]!;
    const second: number = score[1]!;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "ready", length: { type: "at", time: first / 2 }, event: false },
        { name: "lift1", length: { type: "at", time: first }, event: false },
        { name: "beat1", length: { type: "at", time: (first + second) / 2 } },
        { name: "lift2", length: { type: "at", time: second }, event: false },
        { name: "beat2", length: 0.5, fixed: true },
      ],
      names: { beat2: "relax" },
    });
    const props: IAutoMovieMotionHumanBase.IFootwork<Instant> = {
      phases,
      start: "start",
      end: "end",
      steps: [
        {
          side: "right",
          leave: "lift1",
          time: "beat1",
          target: target(context, "right"),
        },
        {
          side: "left",
          leave: "lift2",
          time: "beat2",
          target: target(context, "left"),
        },
      ],
      lift: 0.025,
    };
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: AutoMovieMotionHumanBase.footwork(context, props),
        parts: [],
      });
    for (const [name, time] of [
      ["beat1", 0.5],
      ["footfall1", 0.5],
      ["beat2", row.second],
      ["footfall2", row.second],
      ["relax", row.second],
    ] as const) {
      const event: IAutoMovieMotionEvent | undefined = plan.events.find(
        (candidate: IAutoMovieMotionEvent): boolean => candidate.name === name,
      );
      TestValidator.predicate(
        `${row.source.type}: ${name} is on its beat`,
        event !== undefined && nclose(event.time, time, EPSILON),
      );
    }
    const finish: number = row.second + 0.5;
    TestValidator.predicate(
      `${row.source.type}: 0.5 s exit`,
      nclose(plan.end, finish, EPSILON),
    );
    for (const [part, departure, landing] of [
      ["rightFoot", 0.25, 0.5],
      ["leftFoot", row.leftLeaves, row.second],
    ] as const) {
      const contacts: readonly IAutoMovieMotionHumanPreparedContact[] = plan.contacts.filter(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean => contact.part === part,
      );
      TestValidator.predicate(
        `${row.source.type}: ${part} bears before lift and after landing`,
        contacts.length === 2 &&
          contacts.every((contact): boolean => contact.kind === "plant" && contact.support.kind === "ground") &&
          nclose(contacts[0]!.start, 0, EPSILON) &&
          nclose(contacts[0]!.end, departure / finish, EPSILON) &&
          nclose(contacts[1]!.start, landing / finish, EPSILON) &&
          nclose(contacts[1]!.end, 1, EPSILON),
      );
    }
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanBase.footwork(context, {
          ...props,
          steps: [{ ...props.steps[0]!, leave: "beat1" }, props.steps[1]!],
        }),
    );
    TestValidator.equals(
      `${row.source.type}: zero-length swing`,
      [refusal?.kind, refusal?.axis],
      ["parameter", "steps[0].time"],
    );
  }
}

function target(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionFrameTargetWorld {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const socket = body.surfaces.sockets[side === "left"
    ? "ballLeft"
    : "ballRight"];
  const bone: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
    entry.pose,
  )[AutoMovieEngineBoneIndex[socket.bone]]!;
  const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
  );
  return {
    type: "world",
    transform: {
      position: { ...ball, x: ball.x - 0.045 },
      rotation: entry.feet[side].rotation,
    },
  };
}

type Instant = "start" | "end" | "ready" | "lift1" | "lift2" | "beat1" | "beat2" | "relax";

interface IRow {
  source: IAutoMovieMotionHumanPhases.IBeatSource;
  second: number;
  leftLeaves: number;
}

const ROWS: readonly IRow[] = [
  {
    source: { type: "tempo", bpm: 120, offset: 0.5 },
    second: 1,
    leftLeaves: 0.75,
  },
  {
    source: { type: "cues", entity: "score", mode: "exact" },
    second: 1.25,
    leftLeaves: 0.875,
  },
];

const EPSILON: number = 1e-12;
