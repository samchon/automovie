import type { IAutoMovieHumanBreastRelief, IAutoMovieHumanTrunkFeature, IAutoMovieLoftRelief } from "@automovie/interface";
import { humanTrunkReliefNetFromFeature } from "../../trunk/trunk-relief-net/humanTrunkReliefNetFromFeature";
import { humanTrunkReliefNetMirror } from "../../trunk/trunk-relief-net/humanTrunkReliefNetMirror";

/**
 * Both breasts' windows.
 *
 * @param input The dome, the base and the phase map.
 * @returns The left and the right window.
 */
export function humanBreastReliefCreate(
  input: IAutoMovieHumanBreastRelief.IInput,
): IAutoMovieLoftRelief[] {
  const dome: IAutoMovieHumanTrunkFeature = input.dome;
  const o: [number, number, number] = dome.frame.origin;

  // The footprint's stations: the window over it runs on across the vault
  // onto the shoulders' chain, held under the neck by the base's bounds.
  const stations = {
    start: o[1] + dome.reach.v[0],
    end: o[1] + dome.reach.v[1],
  };

  // The lateral reach in phases on the base: the front's phase rises with z.
  const phases = {
    start: input.phaseOf(o[2] + dome.reach.u[0]),
    end: input.phaseOf(o[2] + dome.reach.u[1]),
  };
  const apex = {
    station: (o[1] - stations.start) / (stations.end - stations.start),
    phase:
      (input.phaseOf(o[2]) - phases.start) / (phases.end - phases.start),
  };
  const left: IAutoMovieLoftRelief = humanTrunkReliefNetFromFeature(
    "trunk.breast.left",
    dome,
    { stations, phases, apex },
    input.base,
  );

  return [
    left,
    humanTrunkReliefNetMirror(left, "trunk.breast.right"),
  ];
}
