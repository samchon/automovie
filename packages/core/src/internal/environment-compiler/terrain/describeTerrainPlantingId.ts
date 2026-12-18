import { describeEnvironmentId } from "../describeEnvironmentId";

/**
 * Why a planting cannot have a name, or `null` for one that it can.
 *
 * A planting has no anchor, so slashes may group its name, as in `woods/oak`. Its
 * models stand beside those of the ground, whose names it leaves alone.
 */
export function describeTerrainPlantingId(id: string): string | null {
  const groups: string[] = id.split("/");
  const bad: string | undefined = groups
    .map(describeEnvironmentId)
    .find((reason): reason is string => reason !== null);
  return (
    bad ??
    (GROUND.includes(groups[0]!)
      ? `"${groups[0]}" names a part of the ground`
      : null)
  );
}

/** What the drawn ground is named after. */
const GROUND: readonly string[] = ["ground", "paths", "regions", "water"];
