import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * Straight-parent bare-coordinate prior, in mm/radians; not a relieved-skin
 * inverse.
 */
export function readHumanF1RootParent(
  axis: IAutoMovieViewAxis.IAxis,
  point: AutoMovieVector3Tuple,
): [number, number] {
  const frame: IAutoMovieLoftSectionFrame = axis.at(0);
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    frame.v,
    frame.u,
  );
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(0) ?? null;
  if (jet === null)
    throw new Error(
      "parent raw-coordinate prior requires its actual path2",
    );
  const speed: number = AutoMovieEngineSolidVector.dot(
    normal,
    jet.first.origin,
  );
  if (Math.abs(speed) === Infinity || speed <= 0)
    throw new Error("parent path coordinate has no positive speed");
  const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    point,
    frame.origin,
  );
  return [
    AutoMovieEngineSolidVector.dot(q, normal) / speed,
    Math.atan2(
      AutoMovieEngineSolidVector.dot(q, frame.v),
      AutoMovieEngineSolidVector.dot(q, frame.u),
    ),
  ];
}
