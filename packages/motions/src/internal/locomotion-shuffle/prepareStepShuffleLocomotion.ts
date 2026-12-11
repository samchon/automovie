import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanStepLocomoted,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { HumanMotionRefusals } from "../human-refusal-diagnostics/HumanMotionRefusals";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { retimeHumanPart } from "../prepared-motion-travel/retimeHumanPart";
import { admitStepGround } from "../prepared-tracks/prepare-step-footwork/admitStepGround";
import type { IStepShuffleLocomotion } from "./prepare-step-shuffle-locomotion/IStepShuffleLocomotion";
import { refuse } from "./prepare-step-shuffle-locomotion/refuse";
import { prepareHumanShuffle } from "./prepareHumanShuffle";

/**
 * Prepare a defensive slide as consecutive non-crossing stance steps. The
 * near foot leads and the other follows under the IBA coaching manual's
 * footwork sequence (pp. 36–39), as used by Step.shuffle.
 */
export function prepareStepShuffleLocomotion(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): IStepShuffleLocomotion {
  admitStepGround(context);
  const yaw: number = context.entry.posture.yaw;
  const facing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"] = props.facing;
  const refusals: AutoMovieMotionHumanRefusal[] = [];
  if (facing !== undefined && facing !== "path" &&
    (facing.type !== "yaw" || AutoMovieEngineMath.wrapDegrees(facing.yaw - yaw) !== 0))
    refusals.push(refuse("facing", facing, "keep the entry facing in a lateral shuffle"));
  const fixed: readonly (keyof IAutoMovieMotionHumanStep.IMeasureLocomote)[] = [
    "face",
    "turn",
    "ground",
    "medium",
    "profile",
    "load",
    "armSwing",
    "elbows",
  ];
  for (const axis of fixed)
    if (props[axis] !== undefined)
      refusals.push(refuse(axis, props[axis], "give a level shuffle with the entry stance and heading"));
  for (const axis of ["entry", "stop"] as const)
    if (props[axis] === "moving")
      refusals.push(refuse(axis, "moving", "use a planted rest boundary"));
  const [target] = props.path ?? [];
  if (props.path?.length !== 1)
    refusals.push(refuse("path", props.path, "give one lateral destination from the entry feet's midpoint"));
  if (refusals.length !== 0)
    throw new HumanMotionRefusals(refusals.map((refusal) => ({ refusal })));
  const { left, right } = context.entry.feet;
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(left.ankle, right.ankle)(
    0.5,
  );
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    AutoMovieEngineVector3.subtract(target!, origin),
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.fromHeading(yaw);
  const distance: number = AutoMovieEngineVector3.length(delta);
  if (distance === 0 || Math.abs(AutoMovieEngineVector3.dot(forward, delta)) > 1e-6)
    throw refuse("path", target, "place the destination directly to either side of the stance");
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    right.ankle,
    left.ankle,
  );
  const along: number = AutoMovieEngineVector3.dot(apart, delta) / distance;
  const first: AutoMovieHumanSide = along > 0 ? "right" : "left";
  if (props.lead !== undefined && props.lead !== first)
    throw refuse("lead", props.lead, "lead with the foot nearer the lateral destination");
  const width: number = Math.abs(along);
  AutoMovieMotionHumanRefusal.Bound.above("stance", width, 0, "m");
  const stance: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    {
      key: "step.stanceShare",
    },
  );
  const timing: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    {
      key: "step.period",
    },
  );
  const clearance: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    {
      key: "step.clearance",
    },
  );
  const stride: number = AutoMovieMotionHumanRefusal.Bound.within(
    "stride",
    props.stride ?? 1,
    0.6,
    1.3,
  );
  const longest: number = Math.min(width, width * stance.value * stride);
  const count: number = Math.ceil(distance / longest);
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    delta,
    1 / count,
  );
  const requested: IAutoMovieMotionHumanStep.IMeasureLocomote["speed"] = props.speed;
  const speed: number = typeof requested === "number"
    ? AutoMovieMotionHumanRefusal.Bound.above("speed", requested, 0, "m/s")
    : longest / timing.value * Math.sqrt(WALK_FROUDE[requested ?? "normal"] / WALK_FROUDE.normal);
  const period: number = distance / count / speed;
  const end: number = count * period;
  const localPhases: IAutoMovieMotionHumanPhases<
    "leadSwing" | "followSwing" | "pairLanded" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "leadSwing", length: period / 2, fixed: true },
      { name: "followSwing", length: period / 2, fixed: true },
      { name: "pairLanded", length: end, fixed: true },
    ],
  });
  const local: IAutoMovieMotionHumanPreparedPart = prepareHumanShuffle(
    context,
    {
      phases: localPhases,
      start: "leadSwing",
      end: "followSwing",
      first,
      travel,
      count,
      follow: { type: "step", start: "followSwing", end: "pairLanded" },
    },
    clearance.value,
  );
  return {
    end,
    place<Instant extends string>(window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>): IAutoMovieMotionHumanPreparedPart {
      const start: number = window.phases.time(window.start);
      const arrival: number = start + end;
      AutoMovieMotionHumanRefusal.Bound.least("end", window.phases.time(window.end), arrival, "s");
      const entered: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases: window.phases });
      const moved: IAutoMovieMotionHumanPreparedPart = retimeHumanPart(local, {
        offset: start, scale: 1, sourceEnd: localPhases.end, targetEnd: window.phases.end,
      });
      return joinHumanParts([
        { ...entered, contacts: entered.contacts.filter(({ part }) => part !== "leftFoot" && part !== "rightFoot") },
        {
          ...moved,
          tracks: moved.tracks.map((track) => ({ ...track, end: window.phases.end })),
          contacts: moved.contacts.map((contact, index) => ({
            ...contact,
            start: local.contacts[index]!.start === 0 ? 0 : contact.start,
            end: local.contacts[index]!.end === 1 ? 1 : contact.end,
          })),
          events: [...moved.events, { name: "arrive", time: arrival }],
          defaults: [stance.use, timing.use, clearance.use],
          ends: { kind: "standing" },
        },
      ]);
    },
    measure(): IAutoMovieMotionHumanStepLocomoted {
      const second: AutoMovieHumanSide = first === "left" ? "right" : "left";
      const footfalls: IAutoMovieMotionHumanStep.ILocomoteFootfall[] = [];
      for (let i: number = 0; i < count; ++i)
        for (const [j, side] of [first, second].entries())
          footfalls.push({
            side, time: (i + (j + 1) / 2) * period,
            point: AutoMovieEngineVector3.horizontal(AutoMovieEngineVector3.addScaled(context.entry.feet[side].ankle, travel, i + 1)),
          });
      return { duration: end, footfalls };
    },
  };
}
