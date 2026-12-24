import type {
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieMotionHumanEffectorHeld,
} from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";

/** A round or unoriented point working surface has no preferred tangent about its local normal. */
export function surfaceSpin(
  props: IRetainedProps,
  effector: IAutoMovieMotionHumanEffectorHeld,
): IAutoMovieMotionContactFreedomSlab | undefined {
  if (!effector.site || effector.axis) return;
  const face = props.participants?.get(effector.prop)?.affordances?.find(
    (item) => item.id === effector.site,
  );
  if (face?.kind === "surface" && (face.symmetry === "round" ||
      (face.symmetry === undefined &&
        face.width === undefined &&
        face.depth === undefined &&
        face.outline === undefined)))
    return { type: "slab", normal: { x: 0, y: 1, z: 0 } } as const;
}
