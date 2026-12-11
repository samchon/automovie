import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { SIDES } from "../reference-frames/SIDES";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Place the heel-ball transfer, returning foot and the optional release. */
export function prepareHammerTurn(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const p = context.params;
  AutoMovieMotionHumanEntry.planted(context);
  HumanMotionBound.least("turns.length", p.turns.length, 1);
  const finish = p.release === true ? "release" : `turn${p.turns.length}`;
  const pivot = p.pivot;
  const step: AutoMovieHumanSide = pivot === "left" ? "right" : "left";
  const contact = (time: number, name: string) => ({
    name,
    length: HumanMotionBound.above(`${name}.seconds`, time, 0, "s"),
    fixed: true,
  });
  let previous = p.windup.posture.yaw;
  const direction = Math.sign(p.turns[0]!.plant.posture.yaw - previous);
  const course = p.turns.map((turn, index) => {
    const heel = index === 0 ? "heel" : `turn${index}`;
    const ball = `ball${index + 1}`;
    const plant = `plant${index + 1}`;
    const end = index < p.turns.length - 1 ? `turn${index + 1}` : finish;
    const total = turn.plant.posture.yaw - previous;
    const angles = [previous, turn.heel.posture.yaw, turn.ball.posture.yaw, turn.plant.posture.yaw];
    if (
      total !== 360 * direction || direction === 0 ||
      angles.slice(1).some((yaw, i) => {
        const increment = (yaw - angles[i]!) * direction;
        return increment <= 0 || increment >= 180;
      })
    )
      throw createHumanMotionAbort({
        kind: "parameter", axis: `turns[${index}]`, value: angles,
        reason: "the three successive keys must describe one whole turn in the same direction",
        fix: "use a 360-degree change in unwrapped yaw, with every key advancing less than half a turn",
      });
    previous = turn.plant.posture.yaw;
    return { turn, heel, ball, plant, end };
  });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      contact(p.windup.seconds, "windup"),
      ...course.flatMap(({ turn, heel, ball, plant }) => [
        contact(turn.heel.seconds, heel),
        contact(turn.ball.seconds, ball),
        contact(turn.plant.seconds, plant),
      ]),
      contact(p.recovery.seconds, finish),
    ],
  });
  return prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        ...SIDES.map((side) => ({ ...AutoMovieMotionHumanFoot.entryContact(context, side), end: "heel" })),
        ...course.flatMap(({ turn, heel, ball, plant, end }): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
          { effector: { type: "foot", side: pivot, point: "heel" }, target: turn.heel.target, kind: "pivot", start: heel, end: ball },
          { effector: { type: "foot", side: pivot, point: "ball" }, target: turn.ball.target, kind: "pivot", start: ball, end: end === finish ? "end" : end },
          { effector: { type: "foot", side: step, point: "sole" }, target: turn.plant.target, start: plant, end: end === finish ? "end" : end },
        ]),
      ],
      keys: [
        { time: "heel", posture: p.windup.posture },
        ...course.flatMap(({ turn, ball, plant, end }) => [
          { time: ball, posture: turn.heel.posture, stop: false },
          { time: plant, posture: turn.ball.posture, stop: false },
          { time: end, posture: turn.plant.posture, stop: false },
        ]),
        { time: "end", posture: p.recovery.posture },
      ],
      balance: "free",
      ends: "standing",
    }),
    (base) => {
      const turning: ReturnType<typeof AutoMovieMotionHumanAuthoring.over> = AutoMovieMotionHumanAuthoring.over(context, [base]);
      const hands = p.implement === undefined
        ? SIDES.flatMap((side) => [
            AutoMovieMotionHumanHand.shape(turning, {
              phases, side, shape: "fist", start: "start", ...(p.release === true ? { end: "release" } : {}),
            }),
            ...(p.release === true ? [AutoMovieMotionHumanHand.shape(turning, {
              phases, side, shape: "flat", start: "release",
            })] : []),
          ])
        : prepareHammerCustody(turning, phases, p.implement, p.release === true);
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        parts: hands,
        family: "hammerTurn",
        decisive: finish,
      });
    },
  );
}

function prepareHammerCustody(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  implement: IAutoMovieMotionHumanHammerTurn.IImplement,
  release: boolean,
): IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
  const { prop, support, freedom } = implement;
  const lead = AutoMovieMotionHumanEntry.held(context, {
    prop,
    ...(implement.hand === undefined ? {} : { side: implement.hand }),
    axis: "implement.prop",
  });
  const second = AutoMovieMotionHumanGrip.on(context, {
    phases,
    side: lead === "left" ? "right" : "left",
    target: { type: "site", entity: prop, site: support },
    freedom,
    time: "heel",
    take: false,
    ...(release ? { release: "release" } : {}),
  });
  if (!second.success) return [second];
  if (!release)
    return [second, AutoMovieMotionHumanCustody.carry(context, {
      phases, prop, sides: [lead], start: "start", end: "end",
    })];
  const throwPart = AutoMovieMotionHumanCustody.launch(
    AutoMovieMotionHumanAuthoring.over(context, [second.value]),
    { phases, prop, sides: [lead], time: "release", aim: { type: "inherit" } },
  );
  const speed = AutoMovieEngineVector3.length(throwPart.launches[0]!.velocity);
  HumanMotionBound.above("release.speed", speed, 0, "m/s");
  return [second, throwPart, AutoMovieMotionHumanHand.shape(context, {
    phases, side: lead, shape: "flat", start: "release",
  })];
}
