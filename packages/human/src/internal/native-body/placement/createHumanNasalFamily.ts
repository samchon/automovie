import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanConicReliefMirrored } from "../../conic/conic-relief/humanConicReliefMirrored";
import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import type { IHumanNasalFamilyParams } from "./IHumanNasalFamilyParams";
import type { IHumanNasalReliefParams } from "./IHumanNasalReliefParams";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementDirection } from "./resolveHumanPlacementDirection";
import { resolveHumanPlacementPath } from "./resolveHumanPlacementPath";

/**
 * Place the fitted nasal wall or cutter in the reference frame.
 *
 * The wall reflects across the median plane. A single nostril has a full
 * section because the opposite nostril mirrors the entire cutter.
 */
export function createHumanNasalFamily(
  params: IHumanNasalFamilyParams,
  table: IHumanPlacingTable,
  frames: IHumanNeutralAssembly["reference"],
): IAutoMovieHumanConicLoft.IFamily {
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name: params.name,
    centres: resolveHumanPlacementPath(table, params.name, frames),
    halves: params.halves,
    up: resolveHumanPlacementDirection(table, params.name + ".up", frames),
    layout:
      params.name === "nose"
        ? humanConicSectionBilateral(params.depth)
        : humanConicSectionLimb(params.depth),
    knots: params.knots,
    values: params.values,
    tips: params.tips,
  };
  if (params.reliefs !== undefined)
    family.reliefs = params.reliefs.map(
      (net: IHumanNasalReliefParams): IAutoMovieLoftRelief => ({
        name: net.name,
        stations: net.stations,
        phases: net.phases,
        axis: resolveHumanPlacementDirection(table, net.name + ".axis", frames),
        ...(net.turning
          ? {
              turn: resolveHumanPlacementDirection(
                table,
                net.name + ".turn",
                frames,
              ),
            }
          : {}),
        rows: net.rows,
        columns: net.columns,
        heights: humanConicReliefMirrored(net.rows, net.columns, net.half),
      }),
    );
  return family;
}
