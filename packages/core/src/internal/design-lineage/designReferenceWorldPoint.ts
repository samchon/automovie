import type {
  IAutoMovieDesignPoint,
  IAutoMovieDesignSourceFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { normalize } from "../rotation/quaternion/normalize";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import { designFrameScale } from "./designFrameScale";
import { unit } from "./unit";

export function designReferenceWorldPoint(
  frame: IAutoMovieDesignSourceFrame,
  point: IAutoMovieDesignPoint,
): IAutoMovieVector3 {
  const meters: number | null = designFrameScale(frame);
  if (meters === null)
    throw new Error(
      `design frame "${frame.id}" has no settled scale, so source point (${point.x}, ${point.y}) has no world position.`,
    );
  const x: IAutoMovieVector3 = unit(frame.axisX);
  const y: IAutoMovieVector3 = unit(frame.axisY);
  const dx: number = (point.x - frame.anchor.x) * meters;
  const dy: number = (point.y - frame.anchor.y) * meters;
  const mapped: IAutoMovieVector3 = {
    x: frame.origin.x + x.x * dx + y.x * dy,
    y: frame.origin.y + x.y * dx + y.y * dy,
    z: frame.origin.z + x.z * dx + y.z * dy,
  };
  const transform: IAutoMovieDesignSourceFrame["transform"] = frame.transform;
  if (transform === null) return mapped;
  const rotated: IAutoMovieVector3 = rotateVector(
    normalize(transform.rotation),
    {
      x: mapped.x * transform.scale.x,
      y: mapped.y * transform.scale.y,
      z: mapped.z * transform.scale.z,
    },
  );
  return add(rotated, transform.translation);
}
