import { EnvironmentFault } from "./EnvironmentFault";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { prepareWaterRegions } from "./prepareWaterRegions";

/**
 * Report open connected regions whose rest water levels differ without preparing
 * wave spectra, route cuts, or spatial indices.
 */
export function checkOpenRegionWaterLevels(
  waters: readonly ICompiledWaterBody[],
  regions: readonly IEnvironmentRegionRecord[],
  openPortals: readonly {
    readonly fromSpaceId: string;
    readonly toSpaceId: string;
  }[],
  resolved?: ReadonlyMap<string, ICompiledWaterBody>,
): EnvironmentFault[] {
  const faults: EnvironmentFault[] = [];
  if (waters.length < 2 || regions.length === 0 || openPortals.length === 0) {
    return faults;
  }
  let byRegionSpace: ReadonlyMap<string, ICompiledWaterBody> | undefined = resolved;
  if (!byRegionSpace) {
    const levels: Map<string, ICompiledWaterBody> = new Map();
    const bind = prepareWaterRegions(regions, levels);
    for (const body of waters) bind(body);
    byRegionSpace = levels;
  }
  for (const portal of openPortals) {
    const wA = byRegionSpace.get(portal.fromSpaceId);
    const wB = byRegionSpace.get(portal.toSpaceId);
    if (!wA || !wB) continue;
    const diff: number = Math.abs(wA.restLevel - wB.restLevel);
    if (diff > 0) {
      faults.push(
        new EnvironmentFault(
          ["waters", wA.id],
          `Open regions "${portal.fromSpaceId}" (${wA.restLevel} m) and "${portal.toSpaceId}" (${wB.restLevel} m) have water levels differing by ${diff} m`,
          undefined,
          undefined,
          diff,
        ),
      );
    }
  }
  return faults;
}
