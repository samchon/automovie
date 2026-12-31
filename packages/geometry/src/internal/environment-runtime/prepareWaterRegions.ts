import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { stationPathKey } from "./stationPathKey";

/** Resolve each water's room once, recording its level only for portal checks. */
export function prepareWaterRegions(
  regions: readonly IEnvironmentRegionRecord[],
  levels?: Map<string, ICompiledWaterBody>,
): (body: ICompiledWaterBody) => IEnvironmentRegionRecord | null {
  let byId: Map<string, IEnvironmentRegionRecord> | undefined;
  let byPath: Map<string, IEnvironmentRegionRecord> | undefined;
  return (body: ICompiledWaterBody): IEnvironmentRegionRecord | null => {
    const id = body.regionSpaceId;
    if (!id || !regions.length) return null;
    if (!byId) {
      byId = new Map();
      for (const region of regions) byId.set(region.spaceId, region);
    }
    let region: IEnvironmentRegionRecord | undefined = byId.get(id);
    if (!region) {
      if (!byPath) {
        byPath = new Map();
        for (const item of regions) byPath.set(stationPathKey(item.path), item);
      }
      region = byPath.get(id);
    }
    if (region && levels) levels.set(region.spaceId, body);
    return region ?? null;
  };
}
