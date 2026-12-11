import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetHeld,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";
import { prepareHumanHandSequence } from "../gesture-vocabulary/phrases/prepareHumanHandSequence";
import { UP } from "../reference-frames/UP";
import type { IStroke } from "./IStroke";
import { prepareHeldTextWrist } from "./prepareHeldTextWrist";
import { thumbKeys } from "./thumbKeys";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Read the screen's material frame once and compose the two hands over it. */
export function prepareHeldText(
  context: IAutoMovieMotionHumanActionContext,
  { prop, screen, wrist, move }: AutoMovieMotionHumanFingerActs.IHeldText,
  phases: IAutoMovieMotionHumanPhases<string>,
  strokes: readonly IStroke[],
): IAutoMovieMotionHumanAuthoring.IPrepareResult["parts"] {
  const holding: AutoMovieHumanSide = context.entry.holds.left === prop
    ? "left"
    : "right";
  if (context.entry.holds[holding] !== prop)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "held.prop",
      value: prop,
      reason: "the touchscreen does not enter in the actor's custody",
      fix: "take the phone in the other hand before texting",
    });
  const typing: AutoMovieHumanSide = holding === "left" ? "right" : "left";
  AutoMovieMotionHumanEntry.free(context, { side: typing, axis: "taps" });
  const site: IAutoMovieAffordance | undefined = context.prop(prop).prop.affordances?.find(
    (affordance): boolean => affordance.id === screen,
  );
  if (site?.kind !== "surface" || site.width === undefined || site.depth === undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "held.screen",
      value: screen,
      reason: "the held device must declare a touchscreen with finite width and depth",
      fix: "name the modeled screen surface on the held device",
    });
  const width: number = site.width;
  const depth: number = site.depth;
  const screenFrame: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetHeld> = {
    type: "offset",
    of: { type: "held", prop },
    transform: { position: site.frame.translation, rotation: site.frame.rotation },
  };
  function bind(target: IAutoMovieMotionFrameTarget, axis: string, hover: boolean): IAutoMovieMotionFrameTarget {
    const base: IAutoMovieMotionFrameTarget = target.type === "offset" ? target.of : target;
    if (base.type !== "site" || base.entity !== prop || base.site !== screen ||
        (target.type === "offset" && target.axes === "world"))
      throw createHumanMotionAbort({
        kind: "affordance", axis, value: target,
        reason: "this frame must be in the held screen's material axes",
        fix: "use the screen site or a site-relative offset",
      });
    const local: IAutoMovieRigidTransform | undefined = target.type === "offset"
      ? target.transform
      : undefined;
    const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
    if ((hover && (local?.position.y ?? 0) <= 0) ||
        (!hover && local !== undefined &&
          (Math.abs(local.position.y) > tolerance ||
            Math.abs(local.position.x) > width / 2 ||
            Math.abs(local.position.z) > depth / 2 ||
            AutoMovieEngineVector3.distance(AutoMovieEngineQuaternion.rotateVector(local.rotation, UP), UP) > tolerance)))
      throw createHumanMotionAbort({
        kind: "affordance", axis, value: target,
        reason: hover ? "the lifted pad must clear the screen face" : "the tap must lie on the finite screen face and use its outward normal",
        fix: hover ? "raise the hover along the screen's +Y" : "place the tap inside the screen's width and depth, on its XZ plane",
      });
    return local === undefined ? screenFrame : { type: "offset", of: screenFrame, transform: local };
  }
  const positive: typeof HumanMotionBound.above = HumanMotionBound.above;
  const bound: readonly IStroke[] = strokes.map((tap: IStroke, index: number): IStroke => {
    positive(`taps[${index}].approach`, tap.approach, 0, "s");
    positive(`taps[${index}].dwell`, tap.dwell, 0, "s");
    positive(`taps[${index}].lift`, tap.lift, 0, "s");
    if (tap.side !== typing)
      throw createHumanMotionAbort({
        kind: "affordance", axis: `taps[${index}].side`, value: tap.side,
        reason: "the phone's holder must keep its grip through the typing sequence",
        fix: `tap with the free ${typing} thumb`,
      });
    return {
      ...tap,
      key: bind(tap.key, `taps[${index}].key`, false),
      hover: bind(tap.hover, `taps[${index}].hover`, true),
    };
  });
  const last: IStroke = bound.at(-1)!;
  const heldTimes: readonly number[] = [
    ...bound.flatMap(({ landed, released }): readonly number[] => [phases.time(landed), phases.time(released)]),
    phases.time(last.lifted),
  ];
  const start: number = heldTimes[0]!;
  const end: number = heldTimes.at(-1)!;
  positive("settle", phases.end - end, 0, "s");
  const carry: ReturnType<typeof AutoMovieMotionHumanCustody.move> | undefined = move === undefined
    ? undefined
    : AutoMovieMotionHumanCustody.move(context, {
        phases, prop, lead: holding, frame: move.frame, path: [{ time: last.landed, pose: move.pose }],
        recourse: [],
      });
  if (carry?.success === false) return [carry];
  const under: IAutoMovieMotionHumanActionContext = carry === undefined
    ? context
    : AutoMovieMotionHumanAuthoring.over(context, [carry.value]);
  const arm: IAutoMovieMotionHumanPreparedPart = prepareHeldTextWrist(under, {
    holding, typing, prop, phases, screen: screenFrame.transform, wrist,
    heldTimes,
  });
  const keys = prepareHumanHandSequence(
    AutoMovieMotionHumanAuthoring.over(under, [arm]),
    { phases, side: typing, keys: thumbKeys(bound, typing), back: "end" },
    { prop, start, end },
  );
  return carry === undefined ? [arm, keys] : [carry, arm, keys];
}
