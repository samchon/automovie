import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieNumberSum,
  IAutoMovieResolvedRig,
  IAutoMovieStagingNumber,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vectorAt } from "../frame-reading/vectorAt";
import { evaluateSum } from "../staging-reading/evaluateSum";
import { findRigCoordinates } from "./findRigCoordinates";
import { placeRigSite } from "./placeRigSite";
import { sweepClipPose } from "./sweepClipPose";

/**
 * Read a number as far as the rig alone gives it: a part of a range, a length at rest, the
 * middle of a draw without a seed and what a table takes without a manner.
 *
 * @param body The body that has the rig. No other one is known here.
 * @returns `null` when it follows from a seed, from the weight or from another body.
 */
export function readRigNumber(
  rig: IAutoMovieResolvedRig,
  body: string,
  value: IAutoMovieStagingNumber,
  restCache?: { frames?: Float64Array; resolve?: ReturnType<typeof findRigCoordinates> },
): number | null {
  if (typeof value === "number") return value;
  const cache: { frames?: Float64Array; resolve?: ReturnType<typeof findRigCoordinates> } = restCache ?? {};
  switch (value.type) {
    case "sum":
      return evaluateSum(
        value as IAutoMovieNumberSum<IAutoMovieStagingNumber>,
        (operand) => readRigNumber(rig, body, operand, cache),
      );
    case "range": {
      if (value.coordinate.body !== body) return null;
      cache.resolve ??= findRigCoordinates(rig);
      const found = cache.resolve(value.coordinate);
      if (!found) return null;
      const share: number | null = readRigNumber(
        rig,
        body,
        value.share as IAutoMovieStagingNumber,
        cache,
      );
      if (share === null) return null;
      const least: number = found.coordinates.reduce(
        (sum, one) => sum + rig.coordinates[one]!.least,
        0,
      );
      const most: number = found.coordinates.reduce(
        (sum, one) => sum + rig.coordinates[one]!.most,
        0,
      );
      return least > -Infinity && most < Infinity
        ? least + share * (most - least)
        : null;
    }
    case "length": {
      if (value.from.body !== body || value.to.body !== body) return null;
      cache.frames ??= sweepClipPose(rig, {
        root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
        values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
      });
      const from = placeAtRest(rig, cache.frames, value.from);
      const to = from !== null ? placeAtRest(rig, cache.frames, value.to) : null;
      if (!from || !to) return null;
      const share: number | null = readRigNumber(
        rig,
        body,
        value.share as IAutoMovieStagingNumber,
        cache,
      );
      return share === null ? null : share * V.distance(from, to);
    }
    case "drawn":
      return value.seed === undefined ? value.mean : null;
    case "table":
      return value.otherwise ?? null;
    case "pendulum":
      return null;
  }
}

/** Where a link or a site on one stands. `null` for loose matter and for a place on a surface. */
function placeAtRest(
  rig: IAutoMovieResolvedRig,
  frames: Float64Array,
  { frame, at }: IAutoMovieFrameBody,
): IAutoMovieVector3 | null {
  if (at) return null;
  const link: number = frame === undefined
    ? 0
    : rig.links.findIndex(({ id }) => id === frame);
  if (link >= 0) return vectorAt(frames, 7 * link);
  const site: number = rig.sites.findIndex(({ id }) => id === frame);
  return site >= 0 && rig.sites[site]!.link >= 0
    ? placeRigSite(rig, frames, site).position
    : null;
}
