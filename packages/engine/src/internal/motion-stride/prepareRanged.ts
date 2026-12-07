import type {
  IAutoMovieMotionStride,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IFrame } from "./IFrame";
import type { IRangeNode } from "./IRangeNode";
import type { IRanged } from "./IRanged";
import { NODE } from "./NODE";
import { inRange } from "./inRange";
import { prepareOffset } from "./prepareOffset";

/**
 * The carrier's point a window is planted under, moved into the leg's range of
 * motion: at each node of the stance the foot in the carrier's frame lies
 * within the deviation of the nominal (towr d6c6787,
 * towr/src/range_of_motion_constraint.cc, BSD-3-Clause,
 * `UpdateConstraintAtInstance` and `UpdateBoundsAtInstance`). towr solves these
 * bounds with the body's motion in one nonlinear program. Here the body and the
 * stance's times are given. Intersect the per-axis offset bounds at the nodes
 * and clamp zero to the result.
 */
export function prepareRanged(
  props: IFrame,
  range: IAutoMovieMotionStride.IRange,
): (
  start: number,
  end: number,
  middle: number,
  carrier: IAutoMovieTransform,
  place: (mount: IAutoMovieVector3) => IAutoMovieVector3,
) => IRanged {
  const across: (min: number, max: number) => number = prepareOffset(
    range.nominal.x,
    range.deviation.x,
  );
  const along: (min: number, max: number) => number = prepareOffset(
    range.nominal.z,
    range.deviation.z,
  );
  const { carrier, mount }: IFrame = props;
  const verify: boolean = props.foothold !== undefined;
  return (
    start: number,
    end: number,
    middle: number,
    middleFrame: IAutoMovieTransform,
    place: (mount: IAutoMovieVector3) => IAutoMovieVector3,
  ): IRanged => {
    const neutral: IAutoMovieVector3 = place(mount);
    neutral.y = 0;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    const nodes: IRangeNode[] | undefined = verify ? [] : undefined;
    function bound(t: number): void {
      const frame: IAutoMovieTransform = t === middle
        ? middleFrame
        : carrier(t);
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        frame.rotation,
      );
      const foot: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(neutral, frame.translation),
      );
      minX = Math.min(minX, foot.x);
      maxX = Math.max(maxX, foot.x);
      minZ = Math.min(minZ, foot.z);
      maxZ = Math.max(maxZ, foot.z);
      nodes?.push({ inverse, translation: { ...frame.translation } });
    }
    bound(end);
    for (let t: number = start; t < end; t += NODE) {
      bound(t);
      if (t + NODE === t) break;
    }
    const adjusted: IAutoMovieVector3 = {
      x: mount.x + across(minX, maxX),
      y: mount.y,
      z: mount.z + along(minZ, maxZ),
    };
    if (nodes === undefined) return { mount: adjusted };
    return {
      mount: adjusted,
      contains: (position: IAutoMovieVector3): boolean =>
        nodes.every((node: IRangeNode): boolean => {
          const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            node.inverse,
            AutoMovieEngineVector3.subtract(position, node.translation),
          );
          return (
            inRange(local.x, range.nominal.x, range.deviation.x) &&
            inRange(local.z, range.nominal.z, range.deviation.z)
          );
        }),
    };
  };
}
