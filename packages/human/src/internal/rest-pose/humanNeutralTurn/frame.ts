import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

import { dot } from "./dot";
import { cross } from "./cross";
import { perpendicular } from "./perpendicular";
import { arc } from "./arc";

export function frame(
  from: AutoMovieVector3Tuple,
  side: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  toSide: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  const first: AutoMovieQuaternionTuple = arc(from, to);
  const carried: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(
    perpendicular(AutoMovieHumanSkeletonMath.rotate(first, side), to),
  );
  const wanted: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(
    perpendicular(toSide, to),
  );
  const angle: number = Math.atan2(
    dot(cross(carried, wanted), to),
    dot(carried, wanted),
  );
  return AutoMovieHumanSkeletonMath.multiply(
    AutoMovieHumanSkeletonMath.fromAxisAngle(to, (angle * 180) / Math.PI),
    first,
  );
}
