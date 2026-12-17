import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { SIDES } from "../reference-frames/SIDES";
import type { IHammerTurnBeat } from "./IHammerTurnBeat";
import type { IHammerTurnPlan } from "./IHammerTurnPlan";

/** Lay out the beating and bearing sequence before fitting its support. */
export function planHammerTurn(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn>,
): IAutoMovieResult<IHammerTurnPlan, IAutoMovieMotionError, null> {
  const p: IAutoMovieMotionHumanHammerTurn = context.params;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const count: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "turns.length",
    p.turns.length,
    {
      kind: "range",
      minimum: 1,
      maximum: null,
      unit: "",
    },
  );
  if (!count.success) return count;
  const finish: string = p.release === true
    ? "release"
    : `turn${p.turns.length}`;
  const pivot: AutoMovieHumanSide = p.pivot;
  const step: AutoMovieHumanSide = pivot === "left" ? "right" : "left";
  let previous: number = p.windup.posture.yaw;
  const direction: number = Math.sign(p.turns[0]!.plant.posture.yaw - previous);
  const course: IHammerTurnBeat[] = [];
  for (const [index, turn] of p.turns.entries()) {
    const heel: string = index === 0 ? "heel" : `turn${index}`;
    const ball: string = `ball${index + 1}`;
    const plant: string = `plant${index + 1}`;
    const end: string = index < p.turns.length - 1
      ? `turn${index + 1}`
      : finish;
    const total: number = turn.plant.posture.yaw - previous;
    const angles: readonly number[] = [
      previous,
      turn.heel.posture.yaw,
      turn.ball.posture.yaw,
      turn.plant.posture.yaw,
    ];
    if (
      total !== 360 * direction || direction === 0 ||
      angles.slice(1).some((yaw: number, i: number): boolean => {
        const increment: number = (yaw - angles[i]!) * direction;
        return increment <= 0 || increment >= 180;
      })
    )
      return refuseHumanMotion({
        kind: "parameter", axis: `turns[${index}]`, value: angles,
        reason: "the three successive keys must describe one whole turn in the same direction",
        fix: "use a 360-degree change in unwrapped yaw, with every key advancing less than half a turn",
      }, context.entry.time);
    previous = turn.plant.posture.yaw;
    course.push({ turn, heel, ball, plant, end });
  }
  const beats: (readonly [string, number])[] = [
    ["windup", p.windup.seconds],
    ...course.flatMap((
      { turn, heel, ball, plant },
    ): (readonly [string, number])[] => [
      [heel, turn.heel.seconds],
      [ball, turn.ball.seconds],
      [plant, turn.plant.seconds],
    ]),
    [finish, p.recovery.seconds],
  ];
  const timing: IAutoMovieMotionHumanPhases.IPhase[] = [];
  for (const [name, seconds] of beats) {
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      `${name}.seconds`,
      seconds,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      },
    );
    if (!admitted.success) return admitted;
    timing.push({ name, length: admitted.value, fixed: true });
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, { phases: timing });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  // Project world-space heel-ball cyclotron targets onto this performer's rigid
  // foot length and entry pivot heel so simultaneous heel/ball handoffs remain
  // physically realizable across body sizes.
  const suffix: "Left" | "Right" = pivot === "left" ? "Left" : "Right";
  const heelSocket = context.body.surfaces.sockets[`heel${suffix}`];
  const ballSocket = context.body.surfaces.sockets[`ball${suffix}`];
  const footLen: number = Math.hypot(
    ballSocket.point.x - heelSocket.point.x,
    ballSocket.point.z - heelSocket.point.z,
  );
  const allWorldCyclotron: boolean =
    heelSocket.bone === ballSocket.bone &&
    footLen > 1e-4 &&
    course.every(({ turn }: IHammerTurnBeat): boolean =>
      turn.heel.target.type === "world" &&
      turn.ball.target.type === "world" &&
      turn.plant.target.type === "world",
    ) &&
    course[0]!.turn.heel.target.type === "world" &&
    course[0]!.turn.ball.target.type === "world" &&
    Math.hypot(
      course[0]!.turn.ball.target.transform.position.x -
        course[0]!.turn.heel.target.transform.position.x,
      course[0]!.turn.ball.target.transform.position.z -
        course[0]!.turn.heel.target.transform.position.z,
    ) > 1e-4;
  const targets: readonly {
    heel: IAutoMovieMotionFrameTarget;
    ball: IAutoMovieMotionFrameTarget;
    plant: IAutoMovieMotionFrameTarget;
  }[] = (() => {
    if (!allWorldCyclotron)
      return course.map(({ turn }: IHammerTurnBeat) => ({
        heel: turn.heel.target,
        ball: turn.ball.target,
        plant: turn.plant.target,
      }));
    const pivotBone = heelSocket.bone;
    const foot = preparePoseBones(context.body, [pivotBone])(context.entry.pose)[
      AutoMovieCoreBoneIndex[pivotBone]
    ]!;
    const entryHeel: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      foot.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(foot.worldRotation, heelSocket.point),
    );
    let prevAuthoredBall: IAutoMovieVector3 | undefined;
    let prevActualBall: IAutoMovieVector3 | undefined;
    return course.map(({ turn }: IHammerTurnBeat, index: number) => {
      if (
        turn.heel.target.type !== "world" ||
        turn.ball.target.type !== "world" ||
        turn.plant.target.type !== "world"
      )
        return { heel: turn.heel.target, ball: turn.ball.target, plant: turn.plant.target };
      const authoredHeel: IAutoMovieVector3 = turn.heel.target.transform.position;
      const authoredBall: IAutoMovieVector3 = turn.ball.target.transform.position;
      const authoredPlant: IAutoMovieVector3 = turn.plant.target.transform.position;
      let actualHeel: IAutoMovieVector3;
      if (index === 0) {
        actualHeel = {
          x: entryHeel.x,
          y: Math.max(authoredHeel.y, entryHeel.y),
          z: entryHeel.z,
        };
      } else {
        const dx: number = authoredHeel.x - prevAuthoredBall!.x;
        const dz: number = authoredHeel.z - prevAuthoredBall!.z;
        const d: number = Math.hypot(dx, dz);
        actualHeel = d > 1e-4
          ? {
              x: prevActualBall!.x + (dx / d) * footLen,
              y: Math.max(authoredHeel.y, entryHeel.y),
              z: prevActualBall!.z + (dz / d) * footLen,
            }
          : authoredHeel;
      }
      const bdx: number = authoredBall.x - authoredHeel.x;
      const bdz: number = authoredBall.z - authoredHeel.z;
      const bd: number = Math.hypot(bdx, bdz);
      const actualBall: IAutoMovieVector3 = bd > 1e-4
        ? {
            x: actualHeel.x + (bdx / bd) * footLen,
            y: Math.max(authoredBall.y, entryHeel.y),
            z: actualHeel.z + (bdz / bd) * footLen,
          }
        : authoredBall;
      const actualPlant: IAutoMovieVector3 = {
        x: authoredPlant.x + (actualBall.x - authoredBall.x),
        y: Math.max(authoredPlant.y, entryHeel.y),
        z: authoredPlant.z + (actualBall.z - authoredBall.z),
      };
      prevAuthoredBall = authoredBall;
      prevActualBall = actualBall;
      return {
        heel: { ...turn.heel.target, transform: { ...turn.heel.target.transform, position: actualHeel } },
        ball: { ...turn.ball.target, transform: { ...turn.ball.target.transform, position: actualBall } },
        plant: { ...turn.plant.target, transform: { ...turn.plant.target.transform, position: actualPlant } },
      };
    });
  })();
  const value: IHammerTurnPlan = {
    phases,
    support: {
      phases,
      contacts: [
        ...SIDES.map((
          side: AutoMovieHumanSide,
        ): IAutoMovieMotionHumanBase.ISupportContact<string> =>
          ({ ...AutoMovieMotionHumanFoot.entryContact(context, side), end: "heel" })),
        ...course.flatMap((
          { heel, ball, plant, end }: IHammerTurnBeat,
          index: number,
        ): IAutoMovieMotionHumanBase.ISupportContact<string>[] => {
          const placed = targets[index]!;
          return [
            { effector: { type: "foot", side: pivot, point: "heel" }, target: placed.heel, kind: "pivot", start: heel, end: ball },
            { effector: { type: "foot", side: pivot, point: "ball" }, target: placed.ball, kind: "pivot", start: ball, end: end === finish ? "end" : end },
            { effector: { type: "foot", side: step, point: "sole" }, target: placed.plant, start: plant, end: end === finish ? "end" : end },
          ];
        }),
      ],
      keys: [
        { time: "heel", posture: p.windup.posture },
        ...course.flatMap((
          { turn, ball, plant, end },
        ): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
          { time: ball, posture: turn.heel.posture, stop: false },
          { time: plant, posture: turn.ball.posture, stop: false },
          { time: end, posture: turn.plant.posture, stop: false },
        ]),
        { time: "end", posture: p.recovery.posture },
      ],
      balance: "free",
      ends: "standing",
    },
    decisive: finish,
  };
  return { ...clock, value };
}
