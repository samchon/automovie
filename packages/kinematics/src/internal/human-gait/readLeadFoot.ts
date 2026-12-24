import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitFooting } from "./IGaitFooting";

/**
 * Read which foot leads a stance.
 *
 * A lifted foot leads one that bears. Of two that bear, the one whose ankle
 * stands farther along the heading leads.
 *
 * @param props.ankle The ankle from the sole's middle in the sole's frame.
 * @returns The lead foot, `level` when neither stands ahead, or `null` when the
 *   bearings do not tell.
 */
export function readLeadFoot(props: {
  footing: IGaitFooting;
  heading: number;
  ankle: IAutoMovieVector3;
}): AutoMovieHumanSide | "level" | null {
  const { footing: { left, right }, heading, ankle } = props;
  if (left.bears !== right.bears) return left.bears ? "right" : "left";
  if (!left.place || !right.place) return null;
  const ahead: number = V.dot(
    V.fromHeading(heading),
    V.subtract(
      Rigid.preparePoint(left.place)(ankle),
      Rigid.preparePoint(right.place)(ankle),
    ),
  );
  if (Math.abs(ahead) <= Film.FILM_REFINEMENT) return "level";
  return ahead > 0 ? "left" : "right";
}
