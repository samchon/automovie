import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieSoundRoom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import { ECHO_TOUCH } from "./ECHO_TOUCH";
import type { IFacePlane } from "./IFacePlane";
import type { IReflector } from "./IReflector";
import type { IRoomEchoes } from "./IRoomEchoes";
import { holdsPlace } from "./holdsPlace";
import { prepareEchoPath } from "./prepareEchoPath";
import { prepareReflectors } from "./prepareReflectors";
import { visitEchoBeams } from "./visitEchoBeams";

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
  planes?: readonly IFacePlane[],
): (
  source: IAutoMovieVector3,
  listener: IAutoMovieVector3,
) => IRoomEchoes | null {
  const order: number = room.reflections ?? 1;
  const faces: readonly IReflector[] =
    order > 0 ? prepareReflectors(room, planes) : [];
  const follow: ReturnType<typeof prepareEchoPath> = prepareEchoPath(faces);
  return (emitter, listener): IRoomEchoes | null => {
    // A source that sank into a face stands on it.
    const source: IAutoMovieVector3 = faces.reduce((
      point,
      face,
    ): IAutoMovieVector3 => {
      const depth: number = face.depth(point);
      return depth < 0 && depth > -ECHO_TOUCH &&
          holdsPlace(face.outline, face.flatten(point))
        ? AutoMovieGeometryVector3.addScaled(point, face.normal, -depth)
        : point;
    }, emitter);
    const paths: IRoomEchoes.IPath[] = [];
    visitEchoBeams(faces, source, order, (beam): void => {
      if (!beam.reaches(listener)) return;
      const heard: IRoomEchoes.IPath | null = follow(source, listener, beam);
      if (heard) paths.push(heard);
    });
    return paths.length === 0
      ? null
      : {
          paths,
          order,
          speedOfSoundMetersPerSecond: room.size.speedOfSoundMetersPerSecond ??
            SPEED_OF_SOUND,
        };
  };
}
