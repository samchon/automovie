import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type {
  AutoMovieMotionHumanInstrumentStroke,
} from "../../authoring/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanObject } from "../../perform";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Prepare the timed bow course from the string and bow geometry.
 *
 * @see https://doi.org/10.3813/AAA.918314
 */
export function prepareHumanBowHair(
  context: IAutoMovieMotionHumanActionContext,
  { bow, string, tilt, sounding, travel, clearance }: AutoMovieMotionHumanInstrumentStroke.IBowHair,
): IAutoMovieResult<AutoMovieMotionHumanInstrumentStroke.IBowHairPlan, IAutoMovieMotionError, null> {
  const checked: ReturnType<typeof AutoMovieMotionHumanObject.check> = AutoMovieMotionHumanObject.check(context, {
    prop: bow,
    sites: ["hairFrog", "hairTip"],
  });
  if (!checked.success) {
    if (checked.errors.some((error: IAutoMovieMotionError): boolean => error.path === "prop"))
      requireHumanValidation(checked, "bow", "prop");
    return { ...checked, errors: checked.errors.map((error: IAutoMovieMotionError): IAutoMovieMotionError => {
      const path: string = checked.errors.length === 1 ? "bow" : `bow.${error.path}`;
      return { ...error, axis: path, path, source: error.source ?? error };
    }) };
  }
  const bar: ReturnType<typeof AutoMovieMotionHumanObject.site> = AutoMovieMotionHumanObject.site(context, {
    prop: string.entity,
    site: string.site,
    kinds: ["bar"],
    axis: "string",
  });
  if (!bar.success) return bar;
  const metres: IAutoMovieErrorRange = { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m" };
  const length: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("string.length", bar.value.length ?? 0, metres);
  if (!length.success) return humanValidationFailure(context, length.errors);
  const frog: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> = readHumanValidation(context, (): IAutoMovieVector3 => AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: bow, site: "hairFrog" },
  })(0).position);
  if (!frog.success) return frog;
  const tip: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> = readHumanValidation(context, (): IAutoMovieVector3 => AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: bow, site: "hairTip" },
  })(0).position);
  if (!tip.success) return tip;
  const hair: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("bow.hairLength", AutoMovieEngineVector3.distance(frog.value, tip.value), metres);
  const at: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("sounding", sounding, { kind: "range", minimum: -0.5, maximum: 0.5, unit: "" });
  const shares: IAutoMovieErrorRange = { kind: "range", minimum: 0, maximum: 1, unit: "" };
  const from: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("travel.from", travel[0], shares);
  const to: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("travel.to", travel[1], shares);
  const moved: ReturnType<typeof admitHumanNumericRange> | undefined = from.success && to.success
    ? admitHumanNumericRange("travel", Math.abs(to.value - from.value), { ...metres, unit: "" })
    : undefined;
  const raisedBy: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("clearance", clearance, metres);
  if (!hair.success || !at.success || !from.success || !to.success || moved?.success === false || !raisedBy.success)
    return humanValidationFailure(context, [
      ...(hair.success ? [] : hair.errors),
      ...(at.success ? [] : at.errors),
      ...(from.success ? [] : from.errors),
      ...(to.success ? [] : to.errors),
      ...(moved?.success === false ? moved.errors : []),
      ...(raisedBy.success ? [] : raisedBy.errors),
    ]);
  const lift: IAutoMovieVector3 = {
    x: 0,
    y: raisedBy.value,
    z: 0,
  };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 1, y: 0, z: 0 },
  )(tilt);
  const hairAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    { x: 0, y: 0, z: 1 },
  );
  const point: IAutoMovieVector3 = { x: at.value * length.value, y: 0, z: 0 };
  const opening: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    point,
    hairAxis,
    -from.value * hair.value,
  );
  const finish: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    point,
    hairAxis,
    -to.value * hair.value,
  );
  const ready: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> =
    {
      type: "offset",
      of: string,
      transform: {
        position: AutoMovieEngineVector3.add(opening, lift),
        rotation: turn,
      },
    };
  const raised: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> = readHumanValidation(context, (): IAutoMovieVector3 => AutoMovieMotionHumanFrame.prepareAt(context, {
    target: ready,
  })(0).position);
  if (!raised.success) return raised;
  return { success: true, value: {
    ready,
    contact: {
      type: "offset",
      of: string,
      transform: { position: opening, rotation: turn },
    },
    approach: AutoMovieEngineVector3.distance(frog.value, raised.value),
    path: {
      type: "polyline",
      points: [opening, finish, AutoMovieEngineVector3.add(finish, lift)],
    },
  } };
}
