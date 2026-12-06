import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { ZERO as ORIGIN } from "../internal/reference-frames/ZERO";

/**
 * Level locomotion can turn in place, reverse at a waypoint, or run backward.
 *
 * Scenarios:
 *
 * 1. The body waits, then turns toward a fixed world point from its standing
 *    root. The fingertips stay continuous at the start. The arrival pose
 *    holds and the feet keep their original midpoint.
 * 2. A short window refuses at the turn's published arrival second.
 * 3. An out-and-back route passes its waypoint and returns facing the way it
 *    came. Landing names remain unique. Both turns bear weight and pass audit.
 * 4. A backpedal run travels opposite its held heading with a flight interval.
 * 5. A fixed-facing walk has the same measured and placed footfall clock.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe the staged turn, route reversal, backpedal and fixed-facing schedule.
 * @evidence contracts/development/testing.md#behavioral-verification Read prepared events and displayed bones from public Step and Performance operations.
 * @evidence contracts/development/testing.md#independent-expectations The target bearing, ankle midpoint, signed travel and film continuity limits define the result independently of the gait solver.
 */
export async function test_motions_authoring_step_locomote(): Promise<void> {
  await turn();
  await reversal();
  await backpedal();
  await fixedFacing();
}

async function turn(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const target: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
  const request: IRequest = {
    mode: "walk",
    facing: {
      type: "world",
      transform: {
        position: target,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    turn: "step",
    seconds: 5,
  };
  const take: AutoMovieMotionHumanPerformance = performance(body, request);
  const segment: IAutoMovieMotionHumanSegment = action(take);
  const posture: ReturnType<typeof take.posture> = take.posture("walker");
  const start: number = segment.offset + eventSecond(segment.motion, "move");
  const arrival: number = segment.offset + eventSecond(segment.motion, "arrive");
  const deadline: number = segment.offset + eventSecond(segment.motion, "hold");
  const entry: IAutoMovieVector3 = posture(segment.entryTime).root;
  // The placement is under the standing body. Its aligned root can sit ahead.
  const bearing: number =
    (Math.atan2(target.x - entry.x, target.z - entry.z) * 180) / Math.PI;
  const waiting: number = posture(segment.offset + WAIT / 2).yaw;
  TestValidator.predicate(
    `turn holds the entry yaw through the start (${waiting} degrees)`,
    Math.abs(start - (segment.offset + WAIT)) <= 1e-9 &&
      yawWithin(waiting, 0) &&
      yawWithin(posture(start).yaw, 0),
  );
  const arrived: ReturnType<typeof posture> = posture(arrival);
  TestValidator.predicate(
    `turn faces the target by arrival (${arrived.yaw} vs ${bearing} degrees)`,
    start < arrival && arrival <= deadline && yawWithin(arrived.yaw, bearing),
  );
  TestValidator.predicate(
    "the arrived heading holds through the end",
    deadline < segment.end &&
      yawWithin(posture((arrival + segment.end) / 2).yaw, bearing) &&
      yawWithin(posture(take.end).yaw, bearing),
  );
  TestValidator.predicate(
    "the turn keeps the entry root on its horizontal spot",
    Math.hypot(arrived.root.x - entry.x, arrived.root.z - entry.z) <=
      AutoMovieEngineFilmTolerance.SITE,
  );
  const before: IAutoMovieVector3 = footMiddle(take, segment.entryTime);
  const after: IAutoMovieVector3 = footMiddle(take, take.end);
  TestValidator.predicate(
    "the feet close about their original midpoint",
    Math.hypot(after.x - before.x, after.z - before.z) <=
      AutoMovieEngineFilmTolerance.SITE,
  );
  const bones: ReturnType<typeof take.bones> = take.bones("walker");
  const beforeEntry: IAutoMovieResolvedBones = bones(start - 1e-4);
  const afterEntry: IAutoMovieResolvedBones = bones(start + 1e-4);
  for (const bone of ["leftMiddleDistal", "rightMiddleDistal"] as const) {
    const index: number = AutoMovieEngineBoneIndex[bone];
    TestValidator.predicate(
      `${bone} crosses the wait-to-gait boundary continuously`,
      AutoMovieEngineVector3.distance(
        beforeEntry[index]!.worldPosition,
        afterEntry[index]!.worldPosition,
      ) <= AutoMovieEngineFilmTolerance.JUMP,
    );
  }
  expectBearing(take);
  expectClean(take);

  const context: IAutoMovieMotionHumanActionContext<IRequest> =
    motionActionContext(body, request, { subject: "walker", seed: SEED });
  const localArrival: number = eventSecond(locomotion(context), "arrive");
  const short: IRequest = { ...request, seconds: 0.01 };
  const failure: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => locomotion({ ...context, params: short }),
  );
  TestValidator.predicate(
    "the short window reports the earliest end in action seconds",
    failure?.kind === "parameter" &&
      failure.axis === "end" &&
      failure.feasible?.kind === "range" &&
      Math.abs((failure.feasible.minimum ?? 0) - localArrival) <= 1e-9,
  );
}

/**
 * A 180-degree path reversal reaches its waypoint before returning.
 *
 * Scenarios:
 *
 * 1. An out-and-back route travels outward and turns back toward the start.
 *    Its numbered landings remain unique in the action's clock.
 * 2. Support stays continuous and the public take audit accepts the motion.
 */
async function reversal(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const waypoint: number = 2;
  const take: AutoMovieMotionHumanPerformance = performance(body, {
    mode: "walk",
    path: [{ x: 0, y: 0, z: waypoint }, ORIGIN],
    seconds: 10,
  });
  const segment: IAutoMovieMotionHumanSegment = action(take);
  const landings: readonly IAutoMovieMotionEvent[] =
    segment.motion.events.filter((event): boolean =>
      /HeelStrike\d+$/.test(event.name),
    );
  TestValidator.predicate(
    "some landing reaches the reversal waypoint",
    landings.some(
      (event): boolean =>
        Math.abs(footMiddle(take, segment.offset + event.time).z - waypoint) <=
        AutoMovieEngineFilmTolerance.SITE,
    ),
  );
  TestValidator.equals(
    "all joined landings have distinct names",
    new Set(landings.map(({ name }) => name)).size,
    landings.length,
  );
  TestValidator.predicate(
    "the performer returns to the origin facing -Z",
    Math.abs(footMiddle(take, take.end).z) <= AutoMovieEngineFilmTolerance.SITE &&
      yawWithin(take.posture("walker")(take.end).yaw, 180),
  );
  expectBearing(take);
  expectClean(take);
}

/**
 * A backpedal above the backward walking limit runs at the entry heading.
 *
 * Scenarios:
 *
 * 1. The root travels in -Z while keeping its world yaw at 0 degrees.
 * 2. Between toe-off and the next heel strike there is an interval with
 *    neither foot on the ground.
 */
async function backpedal(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take: AutoMovieMotionHumanPerformance = performance(body, {
    mode: "backpedal",
    speed: 2.4,
    path: [{ x: 0, y: 0, z: -4 }],
    seconds: 8,
  });
  const { offset, motion }: IAutoMovieMotionHumanSegment = action(take);
  const read: ReturnType<typeof take.posture> = take.posture("walker");
  const start: number = eventSecond(motion, "move");
  const arrival: number = eventSecond(motion, "arrive");
  const middle: number = offset + (start + arrival) / 2;
  const flight: number[] = unborne(motion);
  // Difference the displayed path across a frame centred in the run.
  const halfFrame: number = 1 / 120;
  const before: IAutoMovieVector3 = read(middle - halfFrame).root;
  const after: IAutoMovieVector3 = read(middle + halfFrame).root;
  const yaw: number = (read(middle).yaw * Math.PI) / 180;
  TestValidator.predicate(
    "the performer runs backward while retaining +Z facing",
    Math.abs(footMiddle(take, take.end).z + 4) <=
      AutoMovieEngineFilmTolerance.SITE &&
      [...flight, start, arrival, (start + arrival) / 2].every(
        (t): boolean => yawWithin(read(offset + t).yaw, 0),
      ) &&
      read(middle).root.z < -1,
  );
  TestValidator.predicate(
    "the displayed root moves opposite its facing",
    (after.x - before.x) * Math.sin(yaw) +
      (after.z - before.z) * Math.cos(yaw) <
      -AutoMovieEngineFilmTolerance.REFINEMENT,
  );
  TestValidator.predicate(
    "both feet release between successive running stances",
    flight.some((t): boolean => start < t && t < arrival),
  );
}

/** A fixed-facing route keeps its measured footfall clock when placed. */
async function fixedFacing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const request: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    path: [{ x: 0, y: 0, z: 2 }],
    facing: { type: "yaw", yaw: 0 },
  };
  const prepared: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, request);
  const measured: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, request);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: WAIT, fixed: true },
      { name: "move", length: prepared.end + WAIT, fixed: true },
    ],
  });
  const window = { phases, start: "move", end: "end" } as const;
  const direct: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.locomote(context, { ...request, ...window });
  const placed: IAutoMovieMotionHumanPreparedPart = prepared.place(window);
  const landings: readonly IAutoMovieMotionEvent[] = direct.events.filter(
    ({ name }): boolean => /HeelStrike\d+$/.test(name),
  );
  TestValidator.predicate(
    "placing a prepared walk keeps the full cue order and clock",
    direct.events.length === placed.events.length &&
      direct.events.every(
        ({ name, time }, i): boolean =>
          name === placed.events[i]!.name &&
          Math.abs(time - placed.events[i]!.time) <= 1e-9,
      ),
  );
  TestValidator.predicate(
    "the measured landings retain their order and times under placement",
    measured.success &&
      Math.abs(measured.duration - prepared.end) <= 1e-9 &&
      landings.length === measured.footfalls.length &&
      landings.every(
        ({ name, time }, i): boolean =>
          name.startsWith(`${measured.footfalls[i]!.side}HeelStrike`) &&
          Math.abs(time - WAIT - measured.footfalls[i]!.time) <= 1e-9,
      ),
  );
}

interface IRequest extends IAutoMovieMotionHumanStep.IMeasureLocomote {
  seconds: number;
}

const WAIT: number = 0.4;
const SEED: string = "step locomote";

/** Give the command a nonzero placement before displaying the prepared act. */
function locomotion(
  context: IAutoMovieMotionHumanActionContext<IRequest>,
): IAutoMovieMotionHumanPrepared {
  const { seconds, ...request }: IRequest = context.params;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: WAIT, fixed: true },
      { name: "move", length: seconds, fixed: true },
      { name: "hold", length: 0.4, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanStep.locomote(context, {
      ...request,
      phases,
      start: "move",
      end: "hold",
    }),
    parts: [],
  });
}

function performance(
  body: IAutoMovieMotionHumanBody,
  request: IRequest,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: SEED,
    performers: [
      {
        subject: "walker",
        body,
        at: ORIGIN,
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("walker").play({
      name: "walk",
      anchor: "locomote",
      template: locomotion,
      params: request,
    }).node,
  });
}

function action(
  take: AutoMovieMotionHumanPerformance,
): IAutoMovieMotionHumanSegment {
  return take.segments("walker")[0]!;
}

function eventSecond(
  motion: IAutoMovieMotionHumanPrepared,
  name: string,
): number {
  return motion.events.find((event): boolean => event.name === name)!.time;
}

function footMiddle(
  take: AutoMovieMotionHumanPerformance,
  t: number,
): IAutoMovieVector3 {
  const bones = take.bones("walker")(t);
  const left: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const right: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
    z: (left.z + right.z) / 2,
  };
}

function yawWithin(yaw: number, target: number): boolean {
  return (
    Math.abs(AutoMovieEngineMath.wrapDegrees(yaw - target)) <=
    AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE
  );
}

/** One local second in each open interval without a bearing foot. */
function unborne(motion: IAutoMovieMotionHumanPrepared): number[] {
  const feet: readonly IAutoMovieMotionHumanPreparedContact[] =
    motion.contacts.filter(
      (contact): boolean =>
        (contact.part === "leftFoot" || contact.part === "rightFoot") &&
        (contact.kind === "plant" || contact.kind === "pivot"),
    );
  const keys: readonly number[] = [
    ...new Set([0, 1, ...feet.flatMap(({ start, end }) => [start, end])]),
  ].sort((a, b) => a - b);
  return keys.slice(1).flatMap((end, i): number[] => {
    const ratio: number = (keys[i]! + end) / 2;
    return feet.some((foot): boolean => foot.start <= ratio && ratio < foot.end)
      ? []
      : [motion.end * ratio];
  });
}

function expectBearing(take: AutoMovieMotionHumanPerformance): void {
  TestValidator.equals(
    "a foot bears throughout the stepped turn",
    unborne(action(take).motion).length,
    0,
  );
}

function expectClean(take: AutoMovieMotionHumanPerformance): void {
  const verdict: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(take);
  TestValidator.predicate(
    `the take audit is clean (${JSON.stringify(verdict.findings.slice(0, 6))})`,
    verdict.clean,
  );
}
