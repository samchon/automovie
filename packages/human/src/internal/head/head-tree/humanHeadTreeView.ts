import {
  AutoMovieEngineViewOutline,
  AutoMovieEngineViewParallelAxis,
} from "@automovie/engine";
import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionFullness,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionView,
  IAutoMovieLoftSectionFrame,
  IAutoMovieVector3,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_TREE_METRES } from "./HUMAN_HEAD_TREE_METRES";

/**
 * Explicit caliper/study declaration in metres, separate from production
 * leaves. Factory parallel-axis metadata is preserved; the legacy fallback
 * for other axes is a declaration adapter and does not preserve opaque
 * callbacks.
 *
 * @evidence contracts/common.md#principled-implementation Converts original scalar knots, available jets and known axis declarations to the existing metre schema.
 * @evidence contracts/common.md#clear-and-simple-design One explicit adapter serves source()'s caliper/study boundary; leaf() serves actual production.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Opaque custom callbacks are not claimed as exact declarations and production never uses this adapter for their replay.
 * @evidence contracts/common.md#meaningful-documentation States units, factory metadata and the limited legacy fallback.
 * @evidence contracts/performance.md#efficient-algorithms Linear copies of the original knot arrays and any explicit source-axis records.
 * @evidence contracts/performance.md#reuse-equivalent-work Uses original factory metadata when available rather than a second sampled axis.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns new caller-owned numeric declaration arrays with no source registry.
 */
export function humanHeadTreeView(part: IAutoMovieViewPart): IAutoMovieConstructionView {
  return {
    type: "view",
    name: part.name,
    axis: axis(part),
    stations: part.stations.map(
      (s: number): number => s * HUMAN_HEAD_TREE_METRES,
    ),
    front: {
      positive: outline(part.front.positive),
      negative: outline(part.front.negative),
    },
    side: {
      positive: outline(part.side.positive),
      negative: outline(part.side.negative),
    },
    fullness: fullness(part.fullness),
    pole: part.pole ?? "open",
    order: part.order,
    samples: part.samples,
  };
}

/**
 * The axis as the planes at the part's stations.
 */
function axis(part: IAutoMovieViewPart): IAutoMovieConstructionAxis {
  const original: IAutoMovieConstructionAxis | null =
    AutoMovieEngineViewParallelAxis.source(part.axis);
  if (original !== null) return original;
  const frames: IAutoMovieLoftSectionFrame[] = part.stations.map(
    (s: number): IAutoMovieLoftSectionFrame => part.axis.at(s),
  );
  const first: IAutoMovieLoftSectionFrame = frames[0]!;
  function same(a: readonly number[], b: readonly number[]): boolean {
    return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 1e-9;
  }
  const parallel: boolean = frames.every(
    (f: IAutoMovieLoftSectionFrame): boolean =>
      same(f.u, first.u) && same(f.v, first.v),
  );
  // A straight axis: parallel planes whose origins run along their normal
  // by the station.
  const w: number[] = [
    first.v[1] * first.u[2] - first.v[2] * first.u[1],
    first.v[2] * first.u[0] - first.v[0] * first.u[2],
    first.v[0] * first.u[1] - first.v[1] * first.u[0],
  ];
  const zero: IAutoMovieLoftSectionFrame = part.axis.at(0);
  const straight: boolean =
    parallel &&
    frames.every((f: IAutoMovieLoftSectionFrame, k: number): boolean =>
      same(f.origin, [
        zero.origin[0] + w[0]! * part.stations[k]!,
        zero.origin[1] + w[1]! * part.stations[k]!,
        zero.origin[2] + w[2]! * part.stations[k]!,
      ]),
    );
  if (straight)
    return {
      type: "straight",
      origin: vector(zero.origin, HUMAN_HEAD_TREE_METRES),
      u: vector(first.u, 1),
      v: vector(first.v, 1),
    };
  // A level axis: the world's level planes at the station's height, the
  // origin drifting.
  const level: boolean =
    parallel &&
    same(first.u, [1, 0, 0]) &&
    same(first.v, [0, 0, 1]) &&
    frames.every(
      (f: IAutoMovieLoftSectionFrame, k: number): boolean =>
        Math.abs(f.origin[1] - part.stations[k]!) < 1e-9,
    );
  if (level) {
    function path(c: 0 | 2): IAutoMovieConstructionOutline {
      return {
        knots: part.stations.map(
          (
            s: number,
            k: number,
          ): { site: string; station: number; value: number } => ({
            site: `${part.name}.${k}`,
            station: s * HUMAN_HEAD_TREE_METRES,
            value: frames[k]!.origin[c] * HUMAN_HEAD_TREE_METRES,
          }),
        ),
      };
    }
    return { type: "level", origin: { x: path(0), z: path(2) } };
  }
  return {
    type: "curved",
    knots: part.stations.map(
      (
        s: number,
        k: number,
      ): { station: number; point: IAutoMovieVector3 } => ({
        station: s * HUMAN_HEAD_TREE_METRES,
        point: vector(frames[k]!.origin, HUMAN_HEAD_TREE_METRES),
      }),
    ),
    u: vector(first.u, 1),
    step: HUMAN_HEAD_TREE_METRES,
  };
}

/**
 * An outline's knots, in metres.
 */
function outline(
  o: IAutoMovieViewPart.IOutline,
): IAutoMovieConstructionOutline {
  return AutoMovieEngineViewOutline.scale(
    o,
    HUMAN_HEAD_TREE_METRES,
    HUMAN_HEAD_TREE_METRES,
  );
}

/**
 * A shoulder law's knots, stations in metres and shares as they are.
 */
function shares(
  o: IAutoMovieViewPart.IOutline,
): IAutoMovieConstructionOutline {
  return AutoMovieEngineViewOutline.scale(o, HUMAN_HEAD_TREE_METRES, 1);
}

/**
 * The fullness owner.
 */
function fullness(
  f: IAutoMovieViewPart.IFullness,
): IAutoMovieConstructionFullness {
  if (f.kind === "girth")
    return {
      type: "girth",
      girth: outline(f.girth),
      departures:
        f.departures === undefined
          ? null
          : [
              shares(f.departures[0]),
              shares(f.departures[1]),
              shares(f.departures[2]),
              shares(f.departures[3]),
            ],
    };
  if (f.kind === "shoulder")
    return {
      type: "shoulder",
      shoulder: shares(f.shoulder),
      departures:
        f.departures === undefined
          ? null
          : [
              shares(f.departures[0]),
              shares(f.departures[1]),
              shares(f.departures[2]),
              shares(f.departures[3]),
            ],
    };
  return {
    type: "top",
    shoulders: [
      shares(f.shoulders[0]),
      shares(f.shoulders[1]),
      shares(f.shoulders[2]),
      shares(f.shoulders[3]),
    ],
  };
}

/**
 * A point or direction as the interface's vector, scaled.
 */
function vector(p: readonly number[], scale: number): IAutoMovieVector3 {
  return { x: p[0]! * scale, y: p[1]! * scale, z: p[2]! * scale };
}
