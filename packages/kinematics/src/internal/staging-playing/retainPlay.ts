import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IEditionLeg } from "./IEditionLeg";
import type { IPlayedLegs } from "./IPlayedLegs";
import { isLaidMotion } from "./isLaidMotion";

/**
 * Release solver inputs after writing and measuring the completed motion.
 * An edit renumbers finished curves and uses the leg's separate look history.
 * A deferred report may still need to lay the original movement or recover
 * the curves before joint stops.
 */
export function retainPlay(
  { played, legs, loose }: IPlayedLegs,
): Pick<IPlayedLegs, "played" | "legs"> {
  const final: AutoMovieKinematicsStepPlaying.IMovement = played.movement;
  const report: AutoMovieKinematicsStepPlaying.IMovement =
    isLaidMotion(final, loose) && !final.made?.beforeStops?.size ? finished(final) : final;
  let saved: IEditionLeg[] | undefined;
  for (let i: number = 0; i < legs.length; ++i) {
    const leg: IEditionLeg = legs[i]!;
    const prior: AutoMovieKinematicsStepPlaying.IMovement = leg.behind.movement;
    // When the report and the last leg share a movement, retain it once.
    const movement: AutoMovieKinematicsStepPlaying.IMovement = prior === final ? report : finished(prior);
    if (movement === prior) continue;
    saved ??= legs.slice();
    saved[i] = { ...leg, behind: { ...leg.behind, movement } };
  }
  return {
    played: report === final ? played : { ...played, movement: report },
    legs: saved ?? legs,
  };
}

/** renumberFinished takes none of these working sets into another edition. */
function finished(
  movement: AutoMovieKinematicsStepPlaying.IMovement,
): AutoMovieKinematicsStepPlaying.IMovement {
  if (!movement.made && !movement.locks && !movement.gaps && !movement.resumed) return movement;
  const { made: _made, locks: _locks, gaps: _gaps, resumed: _resumed, ...curves } = movement;
  return curves;
}
