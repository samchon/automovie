import { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

export function velocity(
  maps: readonly ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>[],
  frame: number,
  prev: number,
  bone: AutoMovieHumanoidBone,
  rate: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      maps[frame]!.get(bone)!,
      maps[prev]!.get(bone)!,
    ),
    rate,
  );
}
