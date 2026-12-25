import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";
import { DIGITS } from "../humanoid-surfaces/DIGITS";

/** The bone that carries a site of a person, or `null` for a name that is none. */
export function humanSiteBone(site: string): string | null {
  if (Object.hasOwn(HUMANOID_SURFACE_REGION_TABLE, site))
    return HUMANOID_SURFACE_REGION_TABLE[site]!.station.bone;
  const [, name, side] = /^(.+)(Left|Right)$/.exec(site) ?? [];
  if (name === undefined || side === undefined) return MEDIAN.get(site) ?? null;
  const bone: string | undefined = PAIRED.get(name);
  return bone === undefined ? null : side.toLowerCase() + bone;
}

/** Sites that no ray of a shared region finds, in the middle of the body. */
const MEDIAN: ReadonlyMap<string, string> = new Map([["seat", "hips"], ["back", "chest"]]);

/** The same on both sides, each by its name and its bone without the side. */
const PAIRED: ReadonlyMap<string, string> = new Map([
  ...["palm", "palmBearing", "grip", "fist"].map((name) => [name, "Hand"] as const),
  ...["heel", "ball", "sole", "instep"].map((name) => [name, "Foot"] as const),
  ["toe", "Toes"],
  ...DIGITS.flatMap((digit) => ["Pad", "Tip"].map((end) => [digit.toLowerCase() + end, `${digit}Distal`] as const)),
]);
