import {
  AutoMovieEngineMath,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEnginePlanarRegion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieResult,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectOver,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { createHumanMotionAbort, isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Measure a point above the authored supporting face and its outline. */
export function readHumanObjectOverSurface(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanObject.IOver,
): IAutoMovieResult<IAutoMovieMotionHumanObjectOver, IAutoMovieMotionError, null> {
  const time: number = context.offset + props.time;
  let face: IAutoMovieMotionHumanFrame.IFace | null;
  try {
    face = AutoMovieMotionHumanFrame.prepareFace(context, {
      prop: props.prop,
      site: props.site,
    })(props.time);
  } catch (error) {
    if (!(isHumanMotionAbort(error)) || !error.structural || error.kind !== "affordance" || error.value !== props.prop)
      throw error;
    return { success: false, value: null, errors: [toHumanMotionError(createHumanMotionAbort({ ...error, axis: "prop" }), time)] };
  }
  if (face === null)
    return surfaceFailure(
      `"${props.prop}" has no surface "${props.site}" with an extent`,
      "name a surface affordance of the prop that states its outline or extent",
    );
  const outline: readonly IAutoMoviePlanarPoint[] = face.outline.map(
    ({ x, z }: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x, y: z }),
  );
  const invalid: string | null = AutoMovieEnginePlanarRegion.failure({
    outer: outline,
  });
  if (invalid !== null)
    return surfaceFailure(invalid, "give the surface a simple outline with nonzero area", face.frame.position);
  const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(props.time).position;
  const local: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(
    face.frame,
  )(point);
  const flat: IAutoMovieVector3 = { x: local.x, y: 0, z: local.z };
  const edge: number = Math.min(
    ...face.outline.map((corner: IAutoMovieVector3, i: number): number => {
      const next: IAutoMovieVector3 =
        face.outline[(i + 1) % face.outline.length]!;
      return AutoMovieEngineMath.preparePointSegmentDistance(
        { x: corner.x, y: 0, z: corner.z },
        { x: next.x, y: 0, z: next.z },
      )(flat);
    }),
  );
  if (
    !AutoMovieEnginePlanarGeometry.pointInPolygon(
      { x: local.x, y: local.z },
      outline,
    )
  )
    return {
      success: false,
      value: null,
      errors: [toHumanMotionError(createHumanMotionAbort({
        performer: context.subject,
        kind: "reach",
        axis: "target",
        value: edge,
        reason: `the point lies ${edge} m outside the outline of "${props.prop}"'s ${props.site}`,
        fix: "move the point onto the surface, or read another surface",
      }), time, point)],
    };
  return { success: true, value: { height: local.y, inside: edge } };

  function surfaceFailure(reason: string, fix: string, point?: IAutoMovieVector3): IAutoMovieResult<never, IAutoMovieMotionError, null> {
    return {
      success: false,
      value: null,
      errors: [toHumanMotionError(createHumanMotionAbort({
        performer: context.subject, kind: "affordance", axis: "site", value: props.site, reason, fix,
      }), time, point)],
    };
  }
}
