import { AutoMovieGeometryVector3 } from "@automovie/geometry";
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

interface IRest {
  frames?: Float64Array;
  resolve?: ReturnType<typeof findRigCoordinates>;
  links?: ReadonlyMap<string, number>;
  sites?: ReadonlyMap<string, number>;
  positions?: Map<string, IAutoMovieVector3 | null>;
}

/**
 * Read a number as far as the rig alone gives it: a part of a range, a length at rest, the
 * middle of a draw without a seed and what a table takes without a manner.
 *
 * @param body The body that has the rig. No other one is known here.
 * @returns `null` when it follows from a seed, from the weight or from another body, or when it has to be positive and
 *   is not.
 */
export function readRigNumber(
  rig: IAutoMovieResolvedRig,
  body: string,
  value: IAutoMovieStagingNumber,
  cache: IRest = {},
): number | null {
  if (typeof value === "number") return value;
  switch (value.type) {
    case "shared": {
      // Every use of a name states the same declaration, and one that the rig gives has no draw to share.
      const shared: number | null = readRigNumber(rig, body, value.number, cache);
      return shared !== null && value.positive && shared <= 0 ? null : shared;
    }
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
      if (value.from.at || value.to.at) return null;
      const from = placeAtRest(rig, cache, value.from);
      const to = from !== null ? placeAtRest(rig, cache, value.to) : null;
      if (!from || !to) return null;
      const share: number | null = readRigNumber(
        rig,
        body,
        value.share as IAutoMovieStagingNumber,
        cache,
      );
      return share === null ? null : share * AutoMovieGeometryVector3.distance(from, to);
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
  cache: IRest,
  { frame }: IAutoMovieFrameBody,
): IAutoMovieVector3 | null {
  if (frame === undefined) return { x: 0, y: 0, z: 0 };
  const id = frame;
  cache.positions ??= new Map();
  const known = cache.positions.get(id);
  if (known !== undefined) return known;
  cache.links ??= new Map(rig.links.map(({ id }, index) => [id, index]));
  const link = cache.links.get(id) ?? -1;
  let site = -1;
  if (link < 0) {
    cache.sites ??= new Map(rig.sites.map(({ id }, index) => [id, index]));
    site = cache.sites.get(id) ?? -1;
    if (site < 0 || rig.sites[site]!.link < 0) {
      cache.positions.set(id, null);
      return null;
    }
  }
  cache.frames ??= sweepClipPose(rig, {
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
    values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
  });
  const position = link >= 0 ? vectorAt(cache.frames, 7 * link) : placeRigSite(rig, cache.frames, site).position;
  cache.positions.set(id, position);
  return position;
}
