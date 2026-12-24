import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameWay } from "./IFrameWay";
import { frameWay } from "./frameWay";
import { leastWorkFinding } from "./leastWorkFinding";
import { multiplyVariation } from "./multiplyVariation";
import { piecesDuring } from "./piecesDuring";
import { rootMiddle } from "./rootMiddle";
import { wayRates } from "./wayRates";

/** Each step rounds up by this much more than the few additions and products in it can lose. */
const ROUNDING: number = 1 + 2 ** -40;

/**
 * Carry the bounds of the coordinates outward along both ways to the frames, from the
 * last link that they share.
 *
 * Seen from the other frame, a frame has the turns of both ways after each other, and the
 * difference of both places turned by those of the other. The product rule bounds both.
 * Places are measured from the other frame's root, so a body far from the world's origin
 * has no longer lever than one that stands there.
 */
export function boundFrameVariation({
  staging,
  pieces,
  frame,
  in: seen,
  interval,
}: AutoMovieKinematicsFrameVariation.IProps): IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> {
  const found: AutoMovieKinematicsFrameVariation.IVariation | string = bothWays(staging, pieces, interval, [
    frameWay(staging, pieces, frame, interval),
    seen === null ? WORLD : frameWay(staging, pieces, seen, interval),
  ]);
  if (typeof found !== "string") return { success: true, value: found };
  return {
    success: false,
    value: null,
    errors: [
      leastWorkFinding("AutoMovieKinematicsFrameVariation.bound", {
        kind: "unsupported",
        value: `${interval.start} to ${interval.end} s`,
        expected: "Two frames that joints carry, and an interval inside one piece of every curve above them",
        reason: found,
        fix: "Give the curves of every body above both frames, and cut the interval at their knots.",
      }),
    ],
  };
}

const WORLD: IFrameWay = { nodes: [], base: { x: 0, y: 0, z: 0 }, tail: 0 };

function bothWays(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  [asked, other]: readonly [IFrameWay | string, IFrameWay | string],
): AutoMovieKinematicsFrameVariation.IVariation | string {
  if (typeof asked === "string") return asked;
  if (typeof other === "string") return other;
  let common: number = 0;
  while (
    common < Math.min(asked.nodes.length, other.nodes.length) &&
    asked.nodes[common]!.body === other.nodes[common]!.body &&
    asked.nodes[common]!.link === other.nodes[common]!.link
  )
    ++common;

  const first: IFrameWay.INode | undefined = other.nodes[0];
  const from: IAutoMovieVector3 | string =
    first === undefined || common > 0
      ? other.base
      : rootMiddle(staging, piecesDuring(pieces, first.body, interval), first.body, interval);
  if (typeof from === "string") return from;
  const a: IFrameRates | string = wayRates(staging, pieces, interval, asked, common, from);
  if (typeof a === "string") return a;
  const b: IFrameRates | string = wayRates(staging, pieces, interval, other, common, from);
  if (typeof b === "string") return b;

  const apart: Float64Array = a.place.map((value: number, order: number): number => value + b.place[order]!);
  const rates = (row: Float64Array): Float64Array => row.slice(1).map((value: number): number => value * ROUNDING);
  return { place: rates(multiplyVariation(b.turn, apart)), axes: rates(multiplyVariation(b.turn, a.turn)) };
}
