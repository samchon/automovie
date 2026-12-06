import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWork,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanTrunk,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Fit head contact and clearance at preparation keys.
 *
 * Scenarios:
 *
 * 1. A left temple reaches the point of a reference neck bend.
 * 2. The head moves away from a wall far enough to keep an added 30 mm.
 * 3. Both preparations run a chain solve. Reading each fitted part in
 *    chronological, reverse and repeated order runs no further solve.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the temple point, wall margin and sampling work requirements.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public trunk and clearance commands, reads their parts through the evaluator and counts the action context's solve reports.
 * @evidence contracts/development/testing.md#independent-expectations Independently places a reference temple from a deliberately changed neck posture, measures a 30 mm wall margin over standing and requires zero playback work.
 */
export async function test_motions_authoring_trunk_clearance_prepared_work(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const region = body.surfaces.regions.templeLeft;
  const base = motionActionContext(body, {});
  const entry: IAutoMovieMotionHumanPosture = base.entry.posture;
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones([region.bone]);
  const headIndex: number = AutoMovieEngineBoneIndex[region.bone];
  function temple(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const bone = bones.map(display(posture))[headIndex]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, region.point),
    );
  }
  const near: number = bones.map(display(entry))[headIndex]!.worldPosition.z + 0.15;
  const wall: IAutoMovieMotionHumanObstacle = {
    subject: "wall",
    footprint: [
      { x: -1, y: 0, z: near },
      { x: 1, y: 0, z: near },
      { x: 1, y: 0, z: near + 0.2 },
      { x: -1, y: 0, z: near + 0.2 },
    ],
    bottom: 0,
    top: 3,
  };
  const solved: string[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    obstacles: () => [wall],
    work: (work: IAutoMovieMotionHumanWork): void => {
      if (work.kind === "solve") solved.push(work.command);
    },
  };
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.4,
  });
  const held: number = (phases.time("contact") + phases.time("release")) / 2;
  const [flexion, abduction, twist] = entry.joints.neck ?? [0, 0, 0];
  const target: IAutoMovieVector3 = temple({
    ...entry,
    joints: { ...entry.joints, neck: [flexion, abduction + 5, twist] },
  });
  const head = AutoMovieMotionHumanTrunk.head(context, {
    phases,
    start: "start",
    time: "contact",
    holdEnd: "release",
    end: "end",
    goal: {
      effector: { type: "head", point: "templeLeft" },
      target: {
        type: "world",
        transform: {
          position: target,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
  });
  const subjects = [{ type: "obstacles" }] as const;
  const query = AutoMovieMotionHumanClearance.prepareQuery(context, {
    parts: ["head"],
    subjects,
  });
  const margin: number = query(entry, held)[0]!.distance + 0.03;
  const clearance = AutoMovieMotionHumanClearance.keep(context, {
    phases,
    parts: ["head"],
    subjects,
    start: "contact",
    end: "release",
    margin,
  });
  TestValidator.predicate(
    "both commands solve during preparation",
    solved.includes("AutoMovieMotionHumanTrunk.head") &&
      solved.includes("AutoMovieMotionHumanClearance.keep"),
  );
  const solveCount: number = solved.length;
  function readPart(
    part: IAutoMovieMotionHumanPreparedPart,
  ): (seconds: number) => IAutoMovieMotionHumanPosture {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (seconds: number): IAutoMovieMotionHumanPosture =>
      evaluate(seconds, [], undefined, entry);
  }
  const readHead = readPart(head);
  const readClearance = readPart(clearance);
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.point",
  }).value;
  TestValidator.predicate(
    "the displayed left temple meets its reference position",
    AutoMovieEngineVector3.distance(temple(readHead(held)), target) <= tolerance,
  );
  TestValidator.predicate(
    "the displayed head opens the additional 30 mm wall clearance",
    query(readClearance(held), held)[0]!.distance >= margin - 1e-4,
  );
  for (const seconds of [0, held, phases.end, held, 0]) {
    readHead(seconds);
    readClearance(seconds);
  }
  TestValidator.equals(
    "sampling invokes no new solve",
    solved.length,
    solveCount,
  );
}
