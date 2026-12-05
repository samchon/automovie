import {
  IAutoMovieTransform,
  type IAutoMovieQuaternion,
  type IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { IDENTITY_TRANSFORM } from "./IDENTITY_TRANSFORM";

export function prepareLerpTransform(
  a: IAutoMovieTransform | null,
  b: IAutoMovieTransform | null,
): (u: number) => IAutoMovieTransform | null {
  if (a === null && b === null) return (): null => null;
  const from: IAutoMovieTransform = a ?? IDENTITY_TRANSFORM;
  const to: IAutoMovieTransform = b ?? IDENTITY_TRANSFORM;
  const translation: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.translation, to.translation);
  const rotation: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const scale: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.scale, to.scale);
  return (u: number): IAutoMovieTransform => ({
    translation: translation(u),
    rotation: rotation(u),
    scale: scale(u),
  });
}
