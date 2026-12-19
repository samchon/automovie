import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { reachArm } from "../reach/reachArm";
import { readProp } from "./readProp";
import { softAnchorCount } from "./softAnchorCount";
import { softParticleCount } from "./softParticleCount";

/** A hand gripping a particle of a soft prop along its staged arm path. */
export function planMaterialGrip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  input: IAutoMovieMotionHumanGrip.IOn<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const target = input.target;
  if (target.type !== "material")
    return refuseHumanMotion({
      kind: "parameter",
      axis: "target",
      value: target,
      reason: "a material grip needs a material target",
      fix: "name a soft prop's material particle",
    }, context.offset);
  const reader = readProp(context, target.entity);
  if (reader === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target",
      value: target,
      reason: `the performance has no prop ${target.entity}`,
      fix: "name the soft prop the hands grip",
    }, context.offset);
  const soft = reader.prop.soft;
  if (soft === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target",
      value: target,
      reason: "a material particle must belong to a soft prop",
      fix: "name a prop with a soft domain",
    }, input.phases.time(input.time));
  if (target.anchored === true && softAnchorCount(soft) === 0)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target.anchored",
      value: target,
      reason: "the soft prop holds no anchor for the material to pull against",
      fix: "anchor the soft prop, as a lace through its eyelets",
    }, input.phases.time(input.time));
  if (target.particle !== undefined) {
    const count: number | undefined = softParticleCount(soft);
    if (
      count === undefined ||
      !Number.isInteger(target.particle) ||
      target.particle < 0 ||
      target.particle >= count
    )
      return refuseHumanMotion({
        kind: "parameter",
        axis: "target.particle",
        value: target.particle,
        reason:
          count === undefined
            ? "the soft prop declares no valid particle domain"
            : "the soft prop has no such particle",
        fix: "name one of the prop's particles",
      }, input.phases.time(input.time));
  }
  const phases = input.phases;
  const start: number = phases.time(input.time);
  const end: number = input.release === undefined
    ? phases.end
    : phases.time(input.release);
  const stages = input.stages ?? [];
  if (stages.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "stages",
      value: [],
      reason: "a material grip needs the arm's staged path",
      fix: "list the hand's goals, in clock order",
    }, context.offset + start);
  const arm: ReturnType<typeof reachArm> = reachArm(context, {
    phases,
    side: input.side,
    stages,
    ...(input.start === undefined ? {} : { start: input.start }),
    ...(input.back === undefined ? {} : { back: input.back }),
    ...(input.elbow === undefined ? {} : { elbow: input.elbow }),
    recourse: input.recourse ?? [],
  });
  if (!arm.success) return arm;
  const contact = prepareHumanPart({
    contacts: [{
      part: `${input.side}Hand`,
      kind: "grip",
      start: start / end,
      end: 1,
      support: {
        kind: "prop",
        subject: target.entity,
        ...(target.particle === undefined ? {} : { materialParticle: target.particle }),
      },
    }],
  });
  return withContactWarnings({
    success: true,
    value: joinHumanParts([arm.value, contact]),
  }, arm);
}
