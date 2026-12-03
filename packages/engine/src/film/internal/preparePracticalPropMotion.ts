import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieNodeChannel,
  IAutoMovieSampledChannel,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";

/** Select the prop's clips, binding their world sampler on first use. */
export function preparePracticalPropMotion(
  prop: IAutoMovieCompilePracticalLightMotion["prop"],
  objectMotions: IAutoMovieCompilePracticalLightMotion["objectMotions"],
): preparePracticalPropMotion.IMotion {
  const clips: IAutoMovieClip[] = (objectMotions ?? []).filter(
    (clip: IAutoMovieClip): boolean =>
      clip.tracks.some(
        (track: IAutoMovieTrack): boolean =>
          track.channel.kind === "node" &&
          track.channel.node === prop.id &&
          track.channel.path !== "weights",
      ),
  );
  let world: ((time: number) => IAutoMovieTransform) | undefined;
  return {
    moving: clips.length !== 0,
    prepareWorld: () => (world ??= preparePracticalPropWorld(prop, clips)),
  };
}

export namespace preparePracticalPropMotion {
  /** The motion of one staged prop shared by its bound emitters. */
  export interface IMotion {
    readonly moving: boolean;
    readonly prepareWorld: () => (time: number) => IAutoMovieTransform;
  }
}

/*
 * Prepare the overlay of the canonical started object channels independently
 * on staged TRS.
 */
function preparePracticalPropWorld(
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
