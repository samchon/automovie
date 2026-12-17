import {
  AutoMovieCoreAffordanceValidation,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanGripSlide,
  IAutoMovieMotionHumanGripSwing,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import type { IDriven } from "./IDriven";
import type { IMechanismAmount } from "./IMechanismAmount";
import { defaulted } from "./defaulted";
import { readSwingLine } from "./readSwingLine";
import { slideAxis } from "./slideAxis";

/**
 * A mechanism's signed amount in its unit: a press's or a slide's metres, a
 * turn's or a swing's degrees, with the default it took.
 *
 * - A press with no travel takes the articulation's own, or `press.button`'s
 *   on a part that has no joint.
 * - A slide to a stop or to a place is measured from where the part stands.
 * - A swing stated toward the part's normal takes the sign that first carries
 *   the part that way about its hinge line.
 *
 * @param context The performer.
 * @param props The operated part and its mechanism.
 * @param driven The articulation the part rides; none for a free part.
 * @param time The action second the mechanism starts to move.
 */
export function mechanismAmount(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanGrip.IDrive, "target" | "mechanism">,
  driven: IDriven | undefined,
  time: number,
): IAutoMovieResult<IMechanismAmount, IAutoMovieMotionError, null> {
  const mechanism: IAutoMovieMotionHumanGrip.IMechanism = props.mechanism;
  const film: number = context.offset + time;
  switch (mechanism.type) {
    case "press": {
      const travel: number | undefined =
        mechanism.travel ?? driven?.declared?.travel;
      if (travel !== undefined)
        return { success: true, value: { amount: travel, defaults: [] } };
      const pressed: IAutoMovieMotionHumanDefault.INumbered =
        defaulted(context, "press.button");
      return {
        success: true,
        value: { amount: pressed.value, defaults: [pressed.use] },
      };
    }
    case "slide":
      return slid(mechanism);
    case "turn":
      return { success: true, value: { amount: mechanism.angle, defaults: [] } };
    case "swing":
      return swung(mechanism);
  }

  /** The site's frame as the mechanism starts to move. */
  function site(): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError> {
    return driven === undefined
      ? prepareReferenceFrameAt(context, { target: props.target })(time)
      : driven.frame(0, film);
  }

  function slid(
    slide: IAutoMovieMotionHumanGripSlide,
  ): IAutoMovieResult<IMechanismAmount, IAutoMovieMotionError, null> {
    if (typeof slide.travel === "number")
      return { success: true, value: { amount: slide.travel, defaults: [] } };
    // The joint's range, seen from where the part stands.
    const range: ReturnType<typeof AutoMovieCoreAffordanceValidation.affordanceTravelRange> =
      driven?.declared === undefined
        ? { minimum: null, maximum: null }
        : AutoMovieCoreAffordanceValidation.affordanceTravelRange(driven.declared);
    const base: number = driven?.base ?? 0;
    const most: number = (range.maximum ?? Infinity) - base;
    const least: number = (range.minimum ?? -Infinity) - base;
    if (slide.travel === "rest" && driven !== undefined)
      return { success: true, value: { amount: -base, defaults: [] } };
    if (slide.travel === "forwardStop" && Number.isFinite(most))
      return { success: true, value: { amount: most, defaults: [] } };
    if (typeof slide.travel === "string")
      return refuseHumanMotion({
        performer: context.subject,
        kind: "affordance",
        axis: "mechanism.travel",
        value: slide.travel,
        reason: "the slid part rides no joint with such a stop",
        fix: "name a site on the prop's sliding joint, or state the travel in metres",
      }, film);
    const place: IAutoMovieMotionFrameTarget = slide.travel.to;
    const from: ReturnType<typeof site> = site();
    if (!from.success) return { ...from, value: null };
    const to: ReturnType<typeof site> =
      prepareReferenceFrameAt(context, { target: place })(time);
    if (!to.success) return { ...to, value: null };
    const ahead: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =
      slideStep(slide, from.value);
    if (!ahead.success) return ahead;
    const level: number = AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(to.value.position, from.value.position),
      ahead.value,
    );
    return {
      success: true,
      value: { amount: Math.min(most, Math.max(least, level)), defaults: [] },
    };
  }

  /** The way the slid part goes per metre of travel. */
  function slideStep(
    slide: IAutoMovieMotionHumanGripSlide,
    from: IAutoMovieRigidTransform,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    if (driven === undefined)
      return {
        success: true,
        value: AutoMovieCoreQuaternion.rotateVector(
          from.rotation,
          slideAxis(slide),
        ),
      };
    const range: ReturnType<typeof AutoMovieCoreAffordanceValidation.affordanceTravelRange> =
      AutoMovieCoreAffordanceValidation.affordanceTravelRange(driven.declared!);
    // Read the joint's own line between where the part stands and a stop.
    const reach: number =
      range.maximum !== null && range.maximum > driven.base
        ? range.maximum - driven.base
        : (range.minimum ?? driven.base) - driven.base;
    if (reach === 0)
      return refuseHumanMotion({
        performer: context.subject,
        kind: "affordance",
        axis: "mechanism.travel",
        value: driven.articulation,
        reason: "the slid part's joint has no range to measure its line over",
        fix: "declare the joint's travel, or state the slide in metres",
      }, film);
    const moved: ReturnType<IDriven["frame"]> = driven.frame(reach, film);
    if (!moved.success) return { ...moved, value: null };
    return {
      success: true,
      value: AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(moved.value.position, from.position),
        1 / reach,
      ),
    };
  }

  function swung(
    swing: IAutoMovieMotionHumanGripSwing,
  ): IAutoMovieResult<IMechanismAmount, IAutoMovieMotionError, null> {
    if (swing.toward !== "normal")
      return { success: true, value: { amount: swing.angle, defaults: [] } };
    const from: ReturnType<typeof site> = site();
    if (!from.success) return { ...from, value: null };
    const line: ReturnType<typeof readSwingLine> =
      readSwingLine(context, swing, driven, time);
    if (!line.success) return line;
    // The way a right-handed turn about the line first carries the part.
    const opens: number = AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.cross(
        line.value.axis,
        AutoMovieCoreVector3.subtract(from.value.position, line.value.point),
      ),
      AutoMovieCoreQuaternion.rotateVector(from.value.rotation, { x: 0, y: 1, z: 0 }),
    );
    if (opens === 0)
      return refuseHumanMotion({
        performer: context.subject,
        kind: "affordance",
        axis: "mechanism.toward",
        value: swing.toward,
        reason: "no turn about the hinge line carries the part along its normal",
        fix: "place the part off the hinge line with its normal across it, or swing it toward the hinge",
      }, film);
    return {
      success: true,
      value: { amount: Math.sign(opens) * swing.angle, defaults: [] },
    };
  }
}
