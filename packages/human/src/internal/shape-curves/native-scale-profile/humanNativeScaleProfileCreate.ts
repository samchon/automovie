import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanNativeScaleProfileSmooth } from "./humanNativeScaleProfileSmooth";
import { humanNativeScaleProfileWeight } from "./humanNativeScaleProfileWeight";

/**
 * The endpoint-flat quintic between anchored sites, held at the first and last site's value outside them.
 *
 * @param anchors Material stations in mm, strictly increasing, each with its positive depth and breadth ratio.
 *
 * @evidence contracts/development/implementation.md#principled-implementation h(t) = t^3(10 - 15t + 6t^2), h' = 30t^2(1 - t)^2 / L and h'' = 60t(1 - t)(1 - 2t) / L^2 with t the share of the span L; both derivatives vanish at each site.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One span search serves value and jet; the value expression is the calibration profile's, term for term.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses empty or unordered anchors and nonpositive ratios instead of sorting or clamping them.
 * @evidence contracts/development/common.md#meaningful-documentation States the law, its units and its held ends.
 * @evidence contracts/development/implementation.md#efficient-algorithms O(n) admission once; each read is a linear scan of the few anchors with constant arithmetic.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The anchors are copied once and shared by value and jet.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains only its copied anchors for the caller's lifetime.
 */
export function humanNativeScaleProfileCreate(anchors: readonly (readonly [number, AutoMovieVector2Tuple])[]): AutoMovieHumanNativeScaleProfile.IScale {
  const sites: [number, AutoMovieVector2Tuple][] = anchors.map(
    ([station, value]: readonly [number, AutoMovieVector2Tuple]): [number, AutoMovieVector2Tuple] => [
      station,
      [value[0], value[1]],
    ],
  );
  if (
    sites.length === 0 ||
    !sites.every(
      ([station, value]: [number, AutoMovieVector2Tuple], k: number): boolean =>
        value.every((x: number): boolean => x > 0) &&
        (k === 0 || station > sites[k - 1]![0]),
    )
  )
    throw new Error(
      "scale profile needs increasing sites with positive ratios",
    );

  // The span holding a station: -1 at or before the first site, n past the last, otherwise the index of its right site. A station on
  // a site reads the span ending there, as the calibration profile does.
  function span(station: number): number {
    if (station <= sites[0]![0]) return -1;
    for (let k: number = 1; k < sites.length; k++)
      if (station <= sites[k]![0]) return k;
    return sites.length;
  }
  function held(value: AutoMovieVector2Tuple): AutoMovieHumanNativeScaleProfile.IJet {
    return ({
      value: [value[0], value[1]],
      first: [0, 0],
      second: [0, 0],
    });
  }
  function read(station: number): AutoMovieVector2Tuple {
    const k: number = span(station);
    if (k < 0) return [sites[0]![1][0], sites[0]![1][1]];
    if (k >= sites.length) return [sites.at(-1)![1][0], sites.at(-1)![1][1]];
    const [a, b]: [[number, AutoMovieVector2Tuple], [number, AutoMovieVector2Tuple]] = [
      sites[k - 1]!,
      sites[k]!,
    ];
    const h: number = humanNativeScaleProfileSmooth((station - a[0]) / (b[0] - a[0]));
    return [
      a[1][0] + h * (b[1][0] - a[1][0]),
      a[1][1] + h * (b[1][1] - a[1][1]),
    ];
  }
  function jet(station: number): AutoMovieHumanNativeScaleProfile.IJet {
    const k: number = span(station);
    if (k < 0) return held(sites[0]![1]);
    if (k >= sites.length) return held(sites.at(-1)![1]);
    const [a, b]: [[number, AutoMovieVector2Tuple], [number, AutoMovieVector2Tuple]] = [
      sites[k - 1]!,
      sites[k]!,
    ];
    const length: number = b[0] - a[0];
    const [h, h1, h2]: [number, number, number] = humanNativeScaleProfileWeight(
      (station - a[0]) / length,
      length,
    );
    const rise: AutoMovieVector2Tuple = [
      b[1][0] - a[1][0],
      b[1][1] - a[1][1],
    ];
    return {
      value: [a[1][0] + h * rise[0], a[1][1] + h * rise[1]],
      first: [h1 * rise[0], h1 * rise[1]],
      second: [h2 * rise[0], h2 * rise[1]],
    };
  }
  const first: AutoMovieVector2Tuple = sites[0]![1];
  const constant: AutoMovieVector2Tuple | null = sites.every(
    ([, value]: [number, AutoMovieVector2Tuple]): boolean =>
      value[0] === first[0] && value[1] === first[1],
  )
    ? [first[0], first[1]]
    : null;
  return Object.assign(read, {
    jet,
    breaks: sites.map(
      ([station]: [number, AutoMovieVector2Tuple]): number => station,
    ),
    constant,
  });
}
