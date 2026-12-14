import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieNodeChannel,
  IAutoMovieSampledChannel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import { channelKey } from "../scene-graph/resolve/channelKey";

/**
 * Sample a prop's world transform once at each of the given seconds.
 *
 * Each started translation, rotation and scale channel overlays the staged
 * transform independently; a channel not yet started keeps the staged value. A
 * static prop keeps its staged transform at every second. The clip sequence is
 * prepared once for all seconds, as ozz-animation's `SamplingJob::Run`
 * (`src/animation/runtime/sampling_job.cc`) samples an animation once per
 * ratio into an output buffer every later job reads, and three.js
 * `AnimationMixer._bindAction` shares one property binding among the actions
 * that drive it.
 *
 * @param prop The staged prop.
 * @param clips The object clips that move the prop, in shot order.
 * @param times The seconds to sample, each once.
 * @returns The prop's world transform at each second, by index.
 * @throws {Error} When the clip sequence cannot be prepared.
 */
export function samplePracticalPropWorlds(
  prop: IAutoMovieCompilePracticalLightMotion["prop"],
  clips: readonly IAutoMovieClip[],
  times: readonly number[],
): IAutoMovieTransform[] {
  if (clips.length === 0)
    return times.map((): IAutoMovieTransform => prop.transform);
  const objects: ReturnType<typeof prepareSampleClipSequence> =
    prepareSampleClipSequence(clips);
  function placeOf(path: IAutoMovieNodeChannel["path"]): number {
    return objects.keys.indexOf(
      channelKey({ kind: "node", node: prop.id, path }),
    );
  }
  const translationAt: number = placeOf("translation");
  const rotationAt: number = placeOf("rotation");
  const scaleAt: number = placeOf("scale");
  return times.map((time: number): IAutoMovieTransform => {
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
  });
}
