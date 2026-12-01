import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";

/*
 * A rigid path read at seconds as its keys, at rest at both ends.
 */
export function prepareKeyHumanPath(
  path: (t: number) => IAutoMovieRigidTransform,
): (times: readonly number[]) => IHumanPathKey[] {
  return (times: readonly number[]): IHumanPathKey[] =>
    times.map((time: number, i: number): IHumanPathKey => {
      const read: IAutoMovieRigidTransform = path(time);
      return {
        type: i === 0 || i === times.length - 1 ? "stop" : "pass",
        time,
        point: read.position,
        rotation: read.rotation,
      };
    });
}
