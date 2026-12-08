import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import "../../../generation/AutoMovieHumanF1Placing";
import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanF1NativeSitesMaps } from "./humanF1NativeSitesMaps";
import { humanF1NativeSitesRuns } from "./humanF1NativeSitesRuns";
import { humanF1NativeSitesWindows } from "./humanF1NativeSitesWindows";

/**
 * The reference sites carried to a person by their runs: each keeps its run and tau on the person's path. A person whose run ends are
 * the reference's numbers keeps every station bit for bit.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A site moves with its run (`AutoMovieHumanPathRuns.map`), so a segment length moves its sites and the next run's sites translate.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One material map per path, applied to every site of that path.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Definitions are not re-read on the person's generated wall, which would be circular; mismatched run counts are refused by the map.
 * @evidence contracts/development/implementation.md#efficient-algorithms One run evaluation per path of the person and one map read per site.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Reuses the reference evaluation and its definitions' text.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh site records only.
 */
export function humanF1NativeSitesCarry(reference: AutoMovieHumanF1NativeSites.ISites, person: AutoMovieHumanF1NativeSites.IInput): AutoMovieHumanF1NativeSites.ISites {
  const own: AutoMovieHumanF1NativeSites.ISites["runs"] = humanF1NativeSitesRuns(
    person,
  );
  const forward: Record<keyof AutoMovieHumanF1NativeSites.ISites["runs"], AutoMovieHumanPathRuns.IMap> = humanF1NativeSitesMaps(
    reference,
    person,
  );
  function moved<K extends string>(group: Record<K, AutoMovieHumanF1NativeSites.ISite>): Record<K, AutoMovieHumanF1NativeSites.ISite> {
    return Object.fromEntries(
      (Object.entries(group) as [K, AutoMovieHumanF1NativeSites.ISite][]).map(
        ([key, value]: [K, AutoMovieHumanF1NativeSites.ISite]): [K, AutoMovieHumanF1NativeSites.ISite] => [
          key,
          { ...value, station: forward[value.family](value.station) },
        ],
      ),
    ) as Record<K, AutoMovieHumanF1NativeSites.ISite>;
  }
  return {
    runs: own,
    windows: humanF1NativeSitesWindows(person),
    digits: reference.digits,
    wall: moved(reference.wall),
    arm: moved(reference.arm),
    leg: moved(reference.leg),
    extremities: moved(reference.extremities),
  };
}
