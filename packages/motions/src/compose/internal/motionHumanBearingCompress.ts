import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A chest yielding under a partner's compressions, as one `layer`-stage
 * modifier on the trunk channel's `compression`
 * (`AutoMovieMotionHumanBearing.compress`).
 *
 * At each second the chest site is read on the posture so far and the
 * partner's contact live, with no delay; the compression is the contact's
 * penetration along the site's −Y, `min(depth, max(0, (site − by) · n))`
 * with `n` the site's +Y, so the chest follows the hand down, recoils fully
 * when the hand lifts, and never yields past `depth`. Nothing else of the
 * posture changes: the spine, the shoulders and the head stay where the base
 * holds them. The channel's limit is the `compress.limit` share of the body's
 * chest depth.
 */
export function motionHumanBearingCompress<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICompress<Instant>,
): IAutoMovieMotionHumanAuthoring.IPart {
  if (!(props.depth > 0))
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
      reason: `a chest cannot yield ${props.depth} m`,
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
      reason: `the chest yields at most ${most.toFixed(3)} m, ${limit.value.toFixed(3)} of its ${context.body.measure.chestDepth.toFixed(3)} m depth`,
      fix: "give a depth the chest can yield",
    });
  const from: number = props.phases.at(props.from);
  // The partner must be placed: read its contact once where the window opens.
  try {
    AutoMovieMotionHumanFrame.at(context, { target: props.by, seconds: from });
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "by",
      value: props.by,
      reason: error instanceof Error ? error.message : String(error),
      fix: "press with a contact of a performer placed in the performance",
    });
  }
  const modifier: IAutoMovieMotionHumanModifier = {
    name: "compress",
    stage: "layer",
    channels: ["trunk"],
    influence: props.phases.influence({ from: props.from, to: props.to }),
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => {
      const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        {
          target: props.site,
          seconds: write.seconds,
          before: (seconds: number): IAutoMovieMotionHumanPosture =>
            write.before(seconds),
        },
      );
      const by: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        { target: props.by, seconds: write.seconds },
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        site.rotation,
        { x: 0, y: 1, z: 0 },
      );
      const penetration: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(site.position, by.position),
        normal,
      );
      return {
        ...write.posture,
        compression: Math.min(props.depth, Math.max(0, penetration)),
      };
    },
  };
  return {
    primitives: [],
    modifiers: [modifier],
    events: [],
    claims: [],
    defaults: [limit.use],
    leans: [],
    attachments: [],
  };
}
