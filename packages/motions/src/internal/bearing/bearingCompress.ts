import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanTrackBase } from "../prepared-tracks/prepareHumanTrackBase";
import { readHumanBodySurfaceFrame } from "../reference-frames/readHumanBodySurfaceFrame";
import { siteOf } from "./siteOf";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/**
 * Yield the chest wall along its surface normal under a moving contact.
 */
export function bearingCompress<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICompress<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  if (props.depth <= 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "depth",
      value: props.depth,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m",
        open: "minimum",
      },
      reason: `the chest cannot yield ${props.depth} m`,
      fix: "give a positive depth in metres",
    }, context.offset);
  const limit: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "compress.limit" });
  const most: number = limit.value * context.body.measure.chestDepth;
  if (props.depth > most)
    return refuseHumanMotion({
      kind: "reach",
      axis: "depth",
      value: props.depth,
      feasible: { kind: "range", minimum: 0, maximum: most, unit: "m" },
      reason: `the chest yields at most ${most.toFixed(3)} m`,
      fix: "give a depth within the chest's yield",
    }, context.offset);

  const influence: IAutoMovieMotionInfluence = props.phases.influence({
    start: props.start,
    end: props.end,
  });
  const start: number = influence.start;
  try {
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.by })(start);
  } catch (error: unknown) {
    if (!isHumanMotionAbort(error) || error.structural) throw error;
    const filmTime: number = context.offset + start;
    const errors: readonly IAutoMovieMotionError[] = error.findings === undefined
      ? [toHumanMotionError(error, error.location?.filmTime ?? filmTime, error.location?.point)]
      : error.findings.map(({ refusal, time, point }) =>
        toHumanMotionError(refusal, time ?? filmTime, point),
      );
    return { success: false, value: null, errors };
  }

  const site: IAutoMovieMotionFrameTargetSite | null = siteOf(props.site);
  const own: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    site !== null && (site.entity ?? context.subject) === context.subject
      ? readHumanBodySurfaceFrame(context.body, site.site)
      : undefined;
  const bone: AutoMovieHumanoidBone =
    own?.bone ?? context.body.surfaces.regions.sternum.bone;
  let point: IAutoMovieVector3;
  let inward: IAutoMovieVector3;
  if (own !== undefined && props.site.type === "site") {
    point = { ...own.point };
    inward = AutoMovieEngineVector3.scale(own.normal, -1);
  } else {
    const pressed: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: props.site },
    )(start);
    const carried: IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "link", link: bone },
      })(start);
    const local: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative(carried)(pressed);
    point = local.position;
    inward = AutoMovieEngineQuaternion.rotateVector(local.rotation, {
      x: 0,
      y: -1,
      z: 0,
    });
  }
  const input: string = `bearing.compress ${props.start}-${props.end}`;
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [
      {
        ...prepareHumanTrackBase(humanInfluenceKeys(influence)),
        type: "compression",
        input,
        bone,
        point,
        inward,
        depth: prepareHumanCurve({
          type: "scalar",
          keys: [{ type: "stop", time: start, value: props.depth }],
        }),
      },
    ],
    inputs: [{ name: input, target: props.by }],
    defaults: [limit.use],
  });
  return { success: true, value };
}
