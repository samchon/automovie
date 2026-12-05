import type { IAutoMovieHumanGlutealRelief, IAutoMovieHumanTrunkFeature, IAutoMovieLoftRelief } from "@automovie/interface";
import { humanTrunkReliefNetFromFeature } from "../trunk-relief-net/humanTrunkReliefNetFromFeature";
import { humanTrunkReliefNetMirror } from "../trunk-relief-net/humanTrunkReliefNetMirror";

/**
 * Both buttocks' windows.
 *
 * @param input The dome, the base and the phase map.
 * @returns The left and the right window; none when the dome has no height.
 */
export function humanGlutealReliefCreate(
  input: IAutoMovieHumanGlutealRelief.IInput,
): IAutoMovieLoftRelief[] {
  const dome: IAutoMovieHumanTrunkFeature = input.dome;
  if (dome.height(dome.apex[0], dome.apex[1]) <= 0) return [];
  const o: [number, number, number] = dome.frame.origin;
  const stations = {
    start: o[1] + dome.reach.v[0],
    end: o[1] + dome.reach.v[1],
  };

  // On the back the phase falls as the lateral place rises, so the window's
  // phases run from the lateral edge (smaller z, larger phase is the midline).
  function lateralOf(u: number): number {
    return o[2] + u * dome.frame.lateral[2];
  }
  const edges: number[] = [
    input.phaseOf(lateralOf(dome.reach.u[0])),
    input.phaseOf(lateralOf(dome.reach.u[1])),
  ];
  const phases = { start: Math.min(...edges), end: Math.max(...edges) };
  const apex = {
    station: (o[1] - stations.start) / (stations.end - stations.start),
    phase: (input.phaseOf(lateralOf(dome.apex[0])) - phases.start) /
      (phases.end - phases.start),
  };
  const left: IAutoMovieLoftRelief = humanTrunkReliefNetFromFeature(
    "trunk.buttock.left",
    dome,
    { stations, phases, apex },
    input.base,
  );

  return [
    left,
    humanTrunkReliefNetMirror(left, "trunk.buttock.right"),
  ];
}
