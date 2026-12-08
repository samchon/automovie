import {
  AutoMovieEngineMath,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEnginePlanarRegion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectOver,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { createHumanObjectAffordanceFailure } from "./createHumanObjectAffordanceFailure";

/** Measure a point above the authored supporting face and its outline. */
export function readHumanObjectOverSurface(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanObject.IOver,
): IAutoMovieMotionHumanObjectOver | IAutoMovieMotionHumanMeasureFailure {
  const face: IAutoMovieMotionHumanFrame.IFace | null =
    AutoMovieMotionHumanFrame.prepareFace(context, {
      prop: props.prop,
      site: props.site,
    })(props.time);
  if (face === null)
    return createHumanObjectAffordanceFailure({
      axis: "site",
      value: props.site,
      feasible: null,
      reason: `"${props.prop}" has no surface "${props.site}" with an extent`,
      fix: "name a surface affordance of the prop that states its outline or extent",
    });
  const outline: readonly IAutoMoviePlanarPoint[] = face.outline.map(
    ({ x, z }: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x, y: z }),
  );
  const invalid: string | null = AutoMovieEnginePlanarRegion.failure({
    outer: outline,
  });
  if (invalid !== null)
    return createHumanObjectAffordanceFailure({
      axis: "site",
      value: props.site,
      feasible: null,
      reason: invalid,
      fix: "give the surface a simple outline with nonzero area",
    });
  const local: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(
    face.frame,
  )(
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(
      props.time,
    ).position,
  );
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
      kind: "reach",
      axis: "target",
      value: edge,
      feasible: null,
      reason: `the point lies ${edge} m outside the outline of "${props.prop}"'s ${props.site}`,
      fix: "move the point onto the surface, or read another surface",
    };
  return { success: true, height: local.y, inside: edge };
}
