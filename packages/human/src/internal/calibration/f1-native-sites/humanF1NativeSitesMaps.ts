import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import "../../../generation/AutoMovieHumanF1Placing";
import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsSmooth } from "../../kinematics/path-runs/humanPathRunsSmooth";
import { humanF1NativeSitesRuns } from "./humanF1NativeSitesRuns";

/**
 * The material station map of each path from the reference to a person: every knot, tip, window and site of a family is carried by
 * its run, each run end going to its run end, with the two neighbouring runs' ratios blended over each run end's window
 * (`AutoMovieHumanPathRuns.smooth`, `windows`), so the map and its first two derivatives are continuous and a source function composed
 * with it keeps its own continuity. A station inside a window is carried by the blended map; outside the windows by its run's ratio. A
 * person whose run ends are the reference's numbers gets the shared identity, which returns its input bit for bit.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The limb law's station law (a segment's length moves its run's far end, the run's stations follow and the next run translates), made twice differentiable across each joint's own turn.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One map per path from the two run tables.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Mismatched or non-increasing runs are refused by the map; nothing is clamped.
 * @evidence contracts/development/implementation.md#efficient-algorithms One run evaluation of the person and four constant-size closures.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The reference's runs are read from its one evaluation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Each closure retains two run arrays.
 */
export function humanF1NativeSitesMaps(reference: AutoMovieHumanF1NativeSites.ISites, person: AutoMovieHumanF1NativeSites.IInput): Record<keyof AutoMovieHumanF1NativeSites.ISites["runs"], AutoMovieHumanPathRuns.IMap> {
  const own: AutoMovieHumanF1NativeSites.ISites["runs"] = humanF1NativeSitesRuns(
    person,
  );
  function map(path: keyof AutoMovieHumanF1NativeSites.ISites["runs"]): AutoMovieHumanPathRuns.IMap {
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
