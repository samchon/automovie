import {
  IAutoMovieCopyDriver,
  IAutoMovieDrivenDriver,
  IAutoMovieDriver,
  IAutoMovieNode,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";
import type { ValueDriver } from "./ValueDriver";
import { orderValueDrivers } from "./orderValueDrivers";
import { prepareApplyCopy } from "./prepareApplyCopy";
import { prepareApplyDriven } from "./prepareApplyDriven";

/**
 * Apply copy and driven descriptors to the sampled channel map in dependency
 * order.
 *
 * The function updates the supplied samples in place. Other descriptors are
 * returned in their original order for later passes. Dependency cycles throw.
 * A driven descriptor with no curve uses its linear input and output ranges.
 */
export function resolveDrivers(
  drivers: IAutoMovieDriver[],
  sampled: Map<string, IAutoMovieSampledChannel>,
  nodesById: Map<string, IAutoMovieNode>,
): IAutoMovieDriver[] {
  const value: ValueDriver[] = [];
  const deferred: IAutoMovieDriver[] = [];
  for (const d of drivers)
    if (d.type === "copy" || d.type === "driven") value.push(d);
    else deferred.push(d);

  for (const d of orderValueDrivers(value))
    if (d.type === "copy") applyCopy(d, sampled, nodesById);
    else applyDriven(d, sampled);

  return deferred;
}

// copy

function applyCopy(
  d: IAutoMovieCopyDriver,
  sampled: Map<string, IAutoMovieSampledChannel>,
  nodesById: Map<string, IAutoMovieNode>,
): void {
  prepareApplyCopy(d, nodesById)(sampled);
}

// driven

function applyDriven(
  d: IAutoMovieDrivenDriver,
  sampled: Map<string, IAutoMovieSampledChannel>,
): void {
  prepareApplyDriven(d)(sampled);
}
