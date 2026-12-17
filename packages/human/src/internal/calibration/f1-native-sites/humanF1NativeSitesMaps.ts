import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsSmooth } from "../../kinematics/path-runs/humanPathRunsSmooth";
import type { AutoMovieHumanF1NativeSites } from "../../native-body/f1/AutoMovieHumanF1NativeSites";
import "../../native-body/f1/AutoMovieHumanF1Placing";
import { humanF1NativeSitesRuns } from "./humanF1NativeSitesRuns";

/**
 * The material station map of each path from the reference to a person: every knot, tip, window and site of a family is carried by
 * its run, each run end going to its run end, with the two neighbouring runs' ratios blended over each run end's window
 * (`AutoMovieHumanPathRuns.smooth`, `windows`), so the map and its first two derivatives are continuous and a source function composed
 * with it keeps its own continuity. A station inside a window is carried by the blended map; outside the windows by its run's ratio. A
 * person whose run ends are the reference's numbers gets the shared identity, which returns its input bit for bit.
 */
export function humanF1NativeSitesMaps(
  reference: AutoMovieHumanF1NativeSites.ISites,
  person: AutoMovieHumanF1NativeSites.IInput,
): Record<keyof AutoMovieHumanF1NativeSites.ISites["runs"], AutoMovieHumanPathRuns.IMap> {
  const own: AutoMovieHumanF1NativeSites.ISites["runs"] = humanF1NativeSitesRuns(
    person,
  );
  function map(
    path: keyof AutoMovieHumanF1NativeSites.ISites["runs"],
  ): AutoMovieHumanPathRuns.IMap {
    return humanPathRunsSmooth(
      reference.runs[path],
      own[path],
      reference.windows?.[path] ?? reference.runs[path].slice(2).map((): number => 0),
    );
  }
  return {
    trunk: map("trunk"),
    arm: map("arm"),
    hand: map("hand"),
    leg: map("leg"),
  };
}
