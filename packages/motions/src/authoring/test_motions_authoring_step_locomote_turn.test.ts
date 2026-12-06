import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Cut a moving gait into a turn from its displayed stance.
 *
 * Scenarios:
 * 1. Continue a walk through a bend from an independently observed flat
 *    single-foot stance. The ankle and sole stay continuous, and the route
 *    reaches the new heading.
 * 2. A cut with no ground contact or a first leg opposite the current motion
 *    refuses at the command that owns the gait.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the moving stance, physical continuation and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Places public Step.locomote and Cut commands in a performance and reads the displayed bones and the product's verdict.
 * @evidence contracts/development/testing.md#independent-expectations The flat stance is selected from a separate display of the source. The ground contact and geometric route endpoint define the expectations.
 */
export async function test_motions_authoring_step_locomote_turn(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const subject: string = "walker";
  const begin: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    path: [{ x: 0, y: 0, z: 7 }],
    turn: "step",
  };
  const scene = {
    seed: "moving-turn",
    performers: [
      {
        subject,
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" } as const,
      },
    ],
  };
  const original: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    ...scene,
    composition: AutoMovieMotionHumanChain.subject(subject)
      .play({ name: "travel", params: begin, template: locomote }).node,
  });
  const source: IAutoMovieMotionHumanSegment = original.segments(subject)[0]!;
  const bones: ReturnType<typeof original.bones> = original.bones(subject);
  const ratio: number | undefined = flatSingleFootShare(body, source, bones);
  assert.ok(
    ratio !== undefined,
    "source displays a flat left single-foot stance while travelling",
  );
  const cut: number = source.offset + ratio * source.motion.end;
  const at: IAutoMovieVector3 = original.posture(subject)(cut).root;
  const destination: IAutoMovieVector3 = { x: at.x + 1.5, y: 0, z: at.z + 3 };
  const request: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    entry: "moving",
    turn: "step",
    path: [{ x: at.x, y: 0, z: at.z + 1.5 }, destination],
  };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    ...scene,
    composition: AutoMovieMotionHumanChain.subject(subject)
      .play({ name: "travel", params: begin, template: locomote })
      .until({ type: "share", ratio })
      .play({ name: "turn", params: request, template: locomote }).node,
  });
  const turned: IAutoMovieMotionHumanSegment = take.segments(subject)[1]!;
  assert.ok(Math.abs(turned.entryTime - cut) <= 1e-9);
  assert.ok(turned.context.entry.velocity.linear.z > 0);
  assert.ok(
    turned.context.entry.feet.left.planted && !turned.context.entry.feet.right.planted,
  );
  const display: ReturnType<typeof take.bones> = take.bones(subject);
  const leftBefore: IAutoMovieVector3 = sole(
    body,
    display(cut - 1e-4),
    "left",
    "ball",
  );
  const leftAfter: IAutoMovieVector3 = sole(
    body,
    display(cut + 1e-4),
    "left",
    "ball",
  );
  assert.ok(
    AutoMovieEngineVector3.distance(leftBefore, leftAfter) <= AutoMovieEngineFilmTolerance.SLIP,
  );
  const finish = take.posture(subject)(take.end);
  assert.ok(
    Math.abs(finish.yaw - 45) <= AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
  );
  const report = AutoMovieMotionHumanVerdicts.read(take, 60, {
    start: cut - 0.075,
    end: cut + 0.075,
  });
  assert.ok(
    report.findings.every(
      ({ check }): boolean => check !== "jump" && check !== "slip" && check !== "skate",
    ),
    AutoMovieMotionHumanVerdicts.describe(report),
  );

  const context: IAutoMovieMotionHumanActionContext = turned.context;
  const missing = AutoMovieMotionHumanStep.measureLocomote(
    {
      ...context,
      entry: { ...context.entry, supports: [] },
    },
    request,
  );
  assert.ok(
    !missing.success && missing.kind === "cut" && missing.axis === "support",
  );
  const backwards = AutoMovieMotionHumanStep.measureLocomote(context, {
    ...request,
    path: [{ x: at.x, y: 0, z: at.z - 2 }],
  });
  assert.ok(!backwards.success && backwards.axis === "entry");
}

/** Select a displayed flat stance between the heel and forefoot rockers. */
function flatSingleFootShare(
  body: IAutoMovieMotionHumanBody,
  source: IAutoMovieMotionHumanSegment,
  bones: ReturnType<AutoMovieMotionHumanPerformance["bones"]>,
): number | undefined {
  const { contacts, end } = source.motion;
  const tolerance: number = AutoMovieEngineFilmTolerance.RIGID;
  for (const contact of contacts) {
    if (contact.part !== "leftFoot" || contact.kind !== "plant" ||
      contact.start * end < 1 || contact.end === 1) continue;
    // A plant includes both rockers. Its midpoint can already be heel-up.
    const first: number = Math.ceil(60 * contact.start * end);
    const last: number = 60 * contact.end * end;
    for (let frame: number = first; frame < last; ++frame) {
      const time: number = frame / 60;
      const ratio: number = time / end;
      const onRight: boolean = contacts.some((other): boolean =>
        other.part === "rightFoot" && other.start <= ratio && ratio < other.end,
      );
      if (onRight) continue;
      const displayed: ReturnType<typeof bones> = bones(source.offset + time);
      const heel: IAutoMovieVector3 = sole(body, displayed, "left", "heel");
      const ball: IAutoMovieVector3 = sole(body, displayed, "left", "ball");
      if (Math.max(Math.abs(heel.y), Math.abs(ball.y), Math.abs(heel.y - ball.y)) <= tolerance)
        return ratio;
    }
  }
  return undefined;
}

/** Read one material sole socket on the displayed performer. */
function sole(
  body: IAutoMovieMotionHumanBody,
  bones: ReturnType<ReturnType<AutoMovieMotionHumanPerformance["bones"]>>,
  side: AutoMovieHumanSide,
  name: "heel" | "ball",
): IAutoMovieVector3 {
  const socket = body.surfaces.sockets[`${name}${side === "left" ? "Left" : "Right"}`];
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
    bones[AutoMovieEngineBoneIndex[socket.bone]]!,
  );
}

/** Place either gait with a declared moving cut into the turn. */
function locomote(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IMeasureLocomote>,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: 10, fixed: true }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanStep.locomote(context, {
      ...context.params,
      phases,
      start: "start",
      end: "end",
    }),
    parts: [],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "turn", window: "anytime", blend: 0.1, keep: ["stanceFoot"] },
      ],
    }),
  });
}
