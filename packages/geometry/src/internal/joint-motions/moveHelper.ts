import type { IAutoMovieHelperPose, IAutoMovieVector3 } from "@automovie/interface";

import type { ISum } from "./ISum";
import { addTurn } from "./addTurn";

export function moveHelper(
  helper: IAutoMovieHelperPose,
  sum: ISum,
): IAutoMovieHelperPose {
  const own: IAutoMovieVector3 | null | undefined = helper.translation;
  const slid: boolean =
    sum.translation.x !== 0 ||
      sum.translation.y !== 0 ||
      sum.translation.z !== 0;
  return {
    ...helper,
    flexion: addTurn(helper.flexion, sum.flexion),
    abduction: addTurn(helper.abduction, sum.abduction),
    twist: addTurn(helper.twist, sum.twist),
    ...(slid
      ? {
          translation: {
            x: (own?.x ?? 0) + sum.translation.x,
            y: (own?.y ?? 0) + sum.translation.y,
            z: (own?.z ?? 0) + sum.translation.z,
          },
        }
      : own === undefined
        ? {}
        : { translation: own }),
  };
}
