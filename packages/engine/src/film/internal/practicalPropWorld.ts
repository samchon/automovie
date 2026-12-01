import type {
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieNodeChannel,
  IAutoMovieSampledChannel,
} from "@automovie/interface";
import { IAutoMovieClip, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";

/*
 * Overlay the canonical started object channels independently on staged TRS.
 */
export function practicalPropWorld(
  prop: IAutoMovieCompilePracticalLightMotion["prop"],
  clips: readonly IAutoMovieClip[],
  time: number,
): IAutoMovieTransform {
  if (clips.length === 0) return prop.transform;
  const sampled: Map<string, IAutoMovieSampledChannel> = AutoMovieEngineSequence.sampleClipSequence(
    clips,
    time,
  );
  function read(path: IAutoMovieNodeChannel["path"]): number[] | undefined {
    return sampled.get(AutoMovieEngineResolve.channelKey({ kind: "node", node: prop.id, path }))
      ?.value;
  }
  const translation: number[] | undefined = read("translation");
  const rotation: number[] | undefined = read("rotation");
  const scale: number[] | undefined = read("scale");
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
}
