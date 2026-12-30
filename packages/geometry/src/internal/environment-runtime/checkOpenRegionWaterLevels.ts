import { EnvironmentFault } from "./EnvironmentFault";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { stationPathKey } from "./stationPathKey";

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
): EnvironmentFault[] {
  const faults: EnvironmentFault[] = [];
  if (waters.length < 2 || regions.length === 0 || openPortals.length === 0) {
    return faults;
  }
  const regionBySpace = new Map<string, IEnvironmentRegionRecord>();
  const regionByPath = new Map<string, IEnvironmentRegionRecord>();
  for (const r of regions) {
    regionBySpace.set(r.spaceId, r);
    regionByPath.set(stationPathKey(r.path), r);
  }
  const byRegionSpace = new Map<string, ICompiledWaterBody>();
  for (const body of waters) {
    if (!body.regionSpaceId) continue;
    const region =
      regionBySpace.get(body.regionSpaceId) ??
      regionByPath.get(body.regionSpaceId);
    if (region) byRegionSpace.set(region.spaceId, body);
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
