import type { IAutoMovieTrack, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../../services/AutoMovieKinematicsClipFitting";
import type { IWalk } from "./IWalk";
import { heightOfWalk } from "./heightOfWalk";
import { placeWalk } from "./placeWalk";

/**
 * Sample a walker as a file would: one turning track for each joint and one track for its way.
 *
 * @param rate Samples of a second.
 */
export function recordWalk(walk: IWalk, rate: number): Pick<AutoMovieKinematicsClipFitting.IProps, "clip" | "links"> {
  const times: readonly number[] = Array.from({ length: Math.round(walk.seconds * rate) + 1 }, (_, index) => index / rate);
  const rest = (translation: IAutoMovieVector3): IAutoMovieTransform => ({ translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
  const turn = (node: string, degrees: (second: number) => number): IAutoMovieTrack => ({
    channel: { kind: "node", node, path: "rotation" }, times: [...times], interpolation: "linear",
    values: times.flatMap((time) => [Math.sin((degrees(time) * Math.PI) / 360), 0, 0, Math.cos((degrees(time) * Math.PI) / 360)]),
  });
  const { upper, lower } = walk.legs[0]!;
  return {
    clip: {
      id: "walk", name: null, duration: times.at(-1)!, loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "carrier", path: "translation" }, times: [...times], interpolation: "linear",
          values: times.flatMap((time) => [0, heightOfWalk(walk), walk.speed * time]),
        },
        ...walk.legs.flatMap((leg) => [
          turn(`${leg.id}-upper`, (second) => placeWalk(walk, leg, second).first),
          turn(`${leg.id}-lower`, (second) => placeWalk(walk, leg, second).second),
          ...(leg.sole ? [turn(`${leg.id}-foot`, (second) => -placeWalk(walk, leg, second).first - placeWalk(walk, leg, second).second)] : []),
        ]),
      ],
    },
    links: [
      { id: "carrier", parent: null, rest: rest({ x: 0, y: heightOfWalk(walk) + 0.1 * (upper + lower), z: 0 }) },
      ...walk.legs.flatMap((leg) => [
        { id: `${leg.id}-upper`, parent: "carrier", rest: rest(leg.hip) },
        { id: `${leg.id}-lower`, parent: `${leg.id}-upper`, rest: rest({ x: 0, y: -leg.upper, z: 0 }) },
        ...(leg.sole ? [{ id: `${leg.id}-foot`, parent: `${leg.id}-lower`, rest: rest({ x: 0, y: -leg.lower, z: 0 }) }] : []),
      ]),
    ],
  };
}
