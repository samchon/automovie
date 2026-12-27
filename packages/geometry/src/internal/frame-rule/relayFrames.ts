import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";

/**
 * Place a frame that follows others.
 *
 * Each rule is linear and gives the part of the new velocity that one of them
 * makes. It is applied to the six columns of everything that moves that one.
 */
export function relayFrames(
  at: IAutoMovieRigidTransform,
  parts: readonly {
    readonly of: IFramePlace;
    readonly rule: (twist: IFramePlace.ITwist) => IFramePlace.ITwist;
  }[],
): IFramePlace {
  const sources: IFramePlace.ISource[] = [];
  let given: Float64Array | null = new Float64Array(6);
  for (const { of, rule } of parts) {
    const carry = (
      from: Float64Array,
      first: number,
      stride: number,
      to: Float64Array,
    ): void => {
      const read = (row: number): number => from[first + stride * row]!;
      const { linear, angular }: IFramePlace.ITwist = rule({
        linear: { x: read(0), y: read(1), z: read(2) },
        angular: { x: read(3), y: read(4), z: read(5) },
      });
      to[first] = to[first]! + linear.x;
      to[first + stride] = to[first + stride]! + linear.y;
      to[first + 2 * stride] = to[first + 2 * stride]! + linear.z;
      to[first + 3 * stride] = to[first + 3 * stride]! + angular.x;
      to[first + 4 * stride] = to[first + 4 * stride]! + angular.y;
      to[first + 5 * stride] = to[first + 5 * stride]! + angular.z;
    };
    for (const { body, link, matrix } of of.sources) {
      const moved: Float64Array = new Float64Array(36);
      for (let column: number = 0; column < 6; ++column)
        carry(matrix, column, 6, moved);
      sources.push({ body, link, matrix: moved });
    }
    if (given && of.given) carry(of.given, 0, 1, given);
    else given = null;
  }
  return { at, sources, given };
}
