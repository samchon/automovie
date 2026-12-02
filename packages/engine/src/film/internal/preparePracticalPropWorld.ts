import type {
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieNodeChannel,
  IAutoMovieSampledChannel,
} from "@automovie/interface";
import { IAutoMovieClip, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";

/*
 * Prepare the overlay of the canonical started object channels independently
 * on staged TRS.
 */
export function preparePracticalPropWorld(
  prop: IAutoMovieCompilePracticalLightMotion["prop"],
  clips: readonly IAutoMovieClip[],
): (time: number) => IAutoMovieTransform {
  if (clips.length === 0) return (): IAutoMovieTransform => prop.transform;
  const objects: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence(clips);
  function placeOf(path: IAutoMovieNodeChannel["path"]): number {
    return objects.keys.indexOf(
      AutoMovieEngineResolve.channelKey({ kind: "node", node: prop.id, path }),
    );
  }
  const translationAt: number = placeOf("translation");
  const rotationAt: number = placeOf("rotation");
  const scaleAt: number = placeOf("scale");
  return (time: number): IAutoMovieTransform => {
    const sampled: (IAutoMovieSampledChannel | undefined)[] =
      objects.sample(time);
    const translation: number[] | undefined = sampled[translationAt]?.value;
    const rotation: number[] | undefined = sampled[rotationAt]?.value;
    const scale: number[] | undefined = sampled[scaleAt]?.value;
    return {
      translation:
        translation === undefined
          ? prop.transform.translation
          : { x: translation[0]!, y: translation[1]!, z: translation[2]! },
      rotation:
        rotation === undefined
          ? prop.transform.rotation
          : {
              x: rotation[0]!,
              y: rotation[1]!,
              z: rotation[2]!,
              w: rotation[3]!,
            },
      scale:
        scale === undefined
          ? prop.transform.scale
          : { x: scale[0]!, y: scale[1]!, z: scale[2]! },
    };
  };
}
