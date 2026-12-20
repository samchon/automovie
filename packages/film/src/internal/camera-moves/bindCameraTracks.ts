import type { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolveCameraAt,
  IAutoMovieResolvedCamera,
} from "@automovie/interface";

type IPreparedTrack = AutoMovieGeometryKeyframesOperations.IPreparedTrack;
type IPreparedTracks = AutoMovieGeometryKeyframesOperations.IPreparedTracks;
const channelKey = AutoMovieGeometrySceneGraphOperations.channelKey;

/**
 * Bind the camera after the whole clip passes admission.
 *
 * Godot 7c97c297, scene/animation/animation_mixer.cpp, binds track indices
 * before playback. Here both channels can also share one segment search.
 */
export function bindCameraTracks(
  base: IAutoMovieResolveCameraAt.IBase,
  clip: IPreparedTracks,
  cameraId: string,
): (t: number) => IAutoMovieResolvedCamera {
  function select(
    path: "translation" | "rotation",
  ): IPreparedTrack | undefined {
    const key: string = channelKey({ kind: "node", node: cameraId, path });
    return clip.tracks[clip.keys.indexOf(key)];
  }
  const translation: IPreparedTrack | undefined = select("translation");
  const rotation: IPreparedTrack | undefined = select("rotation");
  const positionClock: number = translation?.clock ?? -1;
  const rotationClock: number = rotation?.clock ?? -1;
  const shared: boolean = rotationClock === positionClock;
  const positionAt: ((time: number) => number) | undefined =
    positionClock < 0 ? undefined : clip.clocks[positionClock];
  const rotationAt: ((time: number) => number) | undefined =
    shared || rotationClock < 0 ? undefined : clip.clocks[rotationClock];
  const { normalize }: IPreparedTracks = clip;
  return (t: number): IAutoMovieResolvedCamera => {
    const time: number = normalize(t);
    const segment: number = positionAt?.(time) ?? 0;
    const p: number[] | undefined = translation?.read(time, segment);
    const q: number[] | undefined = rotation?.read(
      time,
      shared ? segment : (rotationAt?.(time) ?? 0),
    );
    return {
      position: p === undefined
        ? base.translation
        : { x: p[0]!, y: p[1]!, z: p[2]! },
      rotation: q === undefined
        ? base.rotation
        : { x: q[0]!, y: q[1]!, z: q[2]!, w: q[3]! },
    };
  };
}
