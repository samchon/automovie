import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import type { AutoMovieHumanF1NativeSites } from "../../native-body/f1/AutoMovieHumanF1NativeSites";
import "../../native-body/f1/AutoMovieHumanF1Placing";
import { humanF1NativeSitesMaps } from "./humanF1NativeSitesMaps";
import { humanF1NativeSitesRuns } from "./humanF1NativeSitesRuns";
import { humanF1NativeSitesWindows } from "./humanF1NativeSitesWindows";

/**
 * The reference sites carried to a person by their runs: each keeps its run and tau on the person's path. A person whose run ends are
 * the reference's numbers keeps every station bit for bit.
 */
export function humanF1NativeSitesCarry(
  reference: AutoMovieHumanF1NativeSites.ISites,
  person: AutoMovieHumanF1NativeSites.IInput,
): AutoMovieHumanF1NativeSites.ISites {
  const own: AutoMovieHumanF1NativeSites.ISites["runs"] = humanF1NativeSitesRuns(
    person,
  );
  const forward: Record<keyof AutoMovieHumanF1NativeSites.ISites["runs"], AutoMovieHumanPathRuns.IMap> = humanF1NativeSitesMaps(
    reference,
    person,
  );
  function moved<K extends string>(
    group: Record<K, AutoMovieHumanF1NativeSites.ISite>,
  ): Record<K, AutoMovieHumanF1NativeSites.ISite> {
    return Object.fromEntries(
      (Object.entries(group) as [K, AutoMovieHumanF1NativeSites.ISite][]).map(
        (
          [key, value]: [K, AutoMovieHumanF1NativeSites.ISite],
        ): [K, AutoMovieHumanF1NativeSites.ISite] => [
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
