import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { ILevelFrame } from "./ILevelFrame";
import { prepareLevelFrame } from "./prepareLevelFrame";

const AXES: readonly Vector[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * List directions whose sums with factors of 0 and above are the forces of a corner.
 *
 * A round friction cone becomes the pyramid inside it, so no force of the answer passes the
 * friction. One that slides has a single direction. How far a contact can hold on is a shift against its normal, which the caller
 * adds.
 */
export function listContactPushes(
  { normal, friction, pull, slides }: Pick<AutoMovieKinematicsMassSupport.IContact, "normal" | "friction" | "pull" | "slides">,
): readonly Vector[] {
  if (!normal || pull === Infinity)
    return AXES.flatMap((axis) => [axis, V.scale(axis, -1)]);
  if (slides) return [V.addScaled(normal, slides.against, slides.friction)];
  if (!friction) return [normal];
  const { leave }: ILevelFrame = prepareLevelFrame(normal);
  if (friction === Infinity)
    return [normal, ...[AXES[0]!, AXES[2]!].flatMap((axis) => [leave(axis), leave(V.scale(axis, -1))])];
  return Array.from({ length: FRICTION_EDGES }, (_, edge): Vector => {
    const angle: number = (2 * Math.PI * edge) / FRICTION_EDGES;
    return leave({
      x: friction * Math3.cos(angle),
      y: 1,
      z: friction * Math3.sin(angle),
    });
  });
}
