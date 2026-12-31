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
  // Position and attitude are complete already. The motion prescribed by
  // the links and the motion supplied independently are separate requests.
  let sources: IFramePlace.ISource[] | undefined;
  let given: Float64Array | null | undefined;
  return {
    at,
    get sources(): readonly IFramePlace.ISource[] {
      if (sources) return sources;
      const list: IFramePlace.ISource[] = [];
      const byBody: Map<number, Map<number, Float64Array>> = new Map();
      for (const { of, rule } of parts) {
        for (const { body, link, matrix } of of.sources) {
          let links: Map<number, Float64Array> | undefined = byBody.get(body);
          if (links === undefined) {
            links = new Map();
            byBody.set(body, links);
          }
          let moved: Float64Array | undefined = links.get(link);
          if (moved === undefined) {
            moved = new Float64Array(36);
            links.set(link, moved);
            list.push({ body, link, matrix: moved });
          }
          for (let column: number = 0; column < 6; ++column)
            carry(rule, matrix, column, 6, moved);
        }
      }
      sources = list;
      return list;
    },
    get given(): Float64Array | null {
      if (given !== undefined) return given;
      const sum = new Float64Array(6);
      for (const { of, rule } of parts) {
        const velocity = of.given;
        if (!velocity) {
          given = null;
          return null;
        }
        carry(rule, velocity, 0, 1, sum);
      }
      given = sum;
      return sum;
    },
  };

  function carry(
    rule: (twist: IFramePlace.ITwist) => IFramePlace.ITwist,
    from: Float64Array,
    first: number,
    stride: number,
    to: Float64Array,
  ): void {
    const { linear, angular }: IFramePlace.ITwist = rule({
      linear: {
        x: from[first]!,
        y: from[first + stride]!,
        z: from[first + 2 * stride]!,
      },
      angular: {
        x: from[first + 3 * stride]!,
        y: from[first + 4 * stride]!,
        z: from[first + 5 * stride]!,
      },
    });
    to[first] = to[first]! + linear.x;
    to[first + stride] = to[first + stride]! + linear.y;
    to[first + 2 * stride] = to[first + 2 * stride]! + linear.z;
    to[first + 3 * stride] = to[first + 3 * stride]! + angular.x;
    to[first + 4 * stride] = to[first + 4 * stride]! + angular.y;
    to[first + 5 * stride] = to[first + 5 * stride]! + angular.z;
  }
}
