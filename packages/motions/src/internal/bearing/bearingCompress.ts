import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanTrackBase } from "../prepared-tracks/prepareHumanTrackBase";
import { readHumanBodySurfaceFrame } from "../reference-frames/readHumanBodySurfaceFrame";
import { siteOf } from "./siteOf";

/**
 * Yield the chest wall along its surface normal under a moving contact.
 */
export function bearingCompress<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICompress<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if (props.depth <= 0)
    throw new AutoMovieMotionHumanRefusal({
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
    });
  const limit: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "compress.limit" });
  const most: number = limit.value * context.body.measure.chestDepth;
  if (props.depth > most)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "depth",
      value: props.depth,
      feasible: { kind: "range", minimum: 0, maximum: most, unit: "m" },
      reason: `the chest yields at most ${most.toFixed(3)} m`,
      fix: "give a depth within the chest's yield",
    });

  const influence: IAutoMovieMotionInfluence = props.phases.influence({
    start: props.start,
    end: props.end,
  });
  const start: number = influence.start;
  try {
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.by })(start);
  } catch (error: unknown) {
    if (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind !== "participant" &&
      error.kind !== "affordance"
    )
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "by",
      value: props.by,
      reason: error instanceof Error ? error.message : String(error),
      fix: "name a pressing contact the performance places",
    });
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
  return prepareHumanPart({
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
}
