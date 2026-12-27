import {
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieSoundRoom,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import type { IFacePlane } from "./IFacePlane";
import type { IRoomEchoes } from "./IRoomEchoes";
import { facePlane } from "./facePlane";
import { prepareReflectionLoss } from "./prepareReflectionLoss";

const { addScaled } = AutoMovieGeometryVector3;

/**
 * Prepare the first reflections in a room from its faces.
 *
 * Each face mirrors the source, and the straight line from the image to the
 * listener is the way of the sound. It counts where it meets the face inside its
 * outline and no other face stands before it, so a room of any plan answers as
 * it is built. A face that absorbs everything, such as an empty passage, gives
 * no echo, and what lies behind it is not searched.
 *
 * @reference Allen and Berkley, "Image method for efficiently simulating
 *   small-room acoustics", JASA 65 (1979), and Borish, "Extension of the image
 *   model to arbitrary polyhedra", JASA 75 (1984).
 * @param room A room without a finding.
 * @returns The echoes of a sound, or null where the room declares no face or no
 *   echo reaches the listener.
 */
export function prepareRoomEchoes(
  room: IAutoMovieSoundRoom,
): (
  source: IAutoMovieVector3,
  listener: IAutoMovieVector3,
) => IRoomEchoes | null {
  const order: number = room.reflections ?? 1;
  const lossOf: ReturnType<typeof prepareReflectionLoss> = prepareReflectionLoss(
    room,
  );
  const faces: IReflector[] = (order > 0 ? (room.faces ?? []) : []).flatMap(
    ({ outline, absorption, patches = [] }): IReflector[] => {
      const plane: IFacePlane | null = facePlane(outline);
      return plane === null
        ? []
        : [
            {
              ...plane,
              outline: outline.map(plane.flatten),
              loss: lossOf(absorption),
              patches: patches.map((patch) => ({
                outline: patch.outline.map(plane.flatten),
                loss: lossOf(patch.absorption),
              })),
            },
          ];
    },
  );

  function blocked(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    ends: readonly (IReflector | null)[],
  ): boolean {
    return faces.some((face): boolean => {
      if (ends.includes(face)) return false;
      const a: number = face.depth(from);
      const b: number = face.depth(to);
      return Math.min(a, b) < -FLAT && Math.max(a, b) > FLAT &&
        holds(face.outline, face.flatten(between(from, to, a / (a - b))));
    });
  }

  /** The way from the listener back to the source over the faces, the last one first. */
  function follow(
    source: IAutoMovieVector3, listener: IAutoMovieVector3,
    path: readonly { readonly face: IReflector; readonly image: IAutoMovieVector3 }[],
  ): IRoomEchoes.IPath | null {
    const losses: IRoomEchoes.ILoss[] = [];
    let from: IAutoMovieVector3 = listener;
    let left: IReflector | null = null;
    for (const { face, image } of [...path].reverse()) {
      const a: number = face.depth(from);
      const b: number = face.depth(image);
      if (a <= FLAT || b >= -FLAT) return null;
      const met: IAutoMovieVector3 = between(from, image, a / (a - b));
      const place: IAutoMovieVector2 = face.flatten(met);
      if (!holds(face.outline, place)) return null;
      const { loss }: Pick<IReflector, "loss"> =
        face.patches.find((patch): boolean => holds(patch.outline, place)) ??
          face;
      if (loss === null || blocked(from, met, [left, face])) return null;
      losses.push(loss);
      from = met;
      left = face;
    }
    return blocked(from, source, [left])
      ? null
      : { image: path.at(-1)!.image, losses };
  }

  return (emitter, listener): IRoomEchoes | null => {
    // A source that sank into a face stands on it.
    const source: IAutoMovieVector3 = faces.reduce((
      point,
      face,
    ): IAutoMovieVector3 => {
      const depth: number = face.depth(point);
      return depth < 0 && depth > -TOUCH && holds(face.outline, face.flatten(point))
        ? addScaled(point, face.normal, -depth)
        : point;
    }, emitter);
    const paths: IRoomEchoes.IPath[] = [];
    function mirror(
      point: IAutoMovieVector3,
      path: Parameters<typeof follow>[2],
    ): void {
      for (const face of faces) {
        const depth: number = face.depth(point);
        if (depth <= TOUCH) continue;
        const image: IAutoMovieVector3 = addScaled(
          point,
          face.normal,
          -2 * depth,
        );
        const next: Parameters<typeof follow>[2] = [...path, { face, image }];
        const heard: IRoomEchoes.IPath | null = follow(source, listener, next);
        if (heard) paths.push(heard);
        if (next.length < order) mirror(image, next);
      }
    }
    mirror(source, []);
    return paths.length === 0
      ? null
      : {
          paths,
          order,
          speedOfSoundMetersPerSecond: room.size.speedOfSoundMetersPerSecond ?? SPEED_OF_SOUND,
        };
  };
}

/** Whether a place lies in an outline, whose edge belongs to it. */
const holds = (
  outline: readonly IAutoMovieVector2[],
  place: IAutoMovieVector2,
): boolean =>
  AutoMovieGeometryPlanarGeometry.placeInRing(place, outline) >= 0;

/**
 * Metres from a face within which a source stands on it, or sinks into it as a
 * foot into a floor. Its echo from that face arrives within three samples and is
 * part of the sound that it has at its own level.
 */
const TOUCH: number = 0.01;

/** Metres within which a point lies in a plane, after some mirrorings. */
const FLAT: number = 1e-6;

/** A face with everything that a way needs of it. */
interface IReflector extends IFacePlane {
  readonly outline: readonly IAutoMovieVector2[];
  readonly loss: IRoomEchoes.ILoss | null;
  readonly patches: readonly { readonly outline: readonly IAutoMovieVector2[]; readonly loss: IRoomEchoes.ILoss | null }[];
}

/** The point at a share of the way from one point to another. */
function between(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  share: number,
): IAutoMovieVector3 {
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
    z: from.z + (to.z - from.z) * share,
  };
}
