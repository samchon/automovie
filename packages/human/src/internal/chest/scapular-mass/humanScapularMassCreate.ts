import type { IAutoMovieHumanScapularMass, IAutoMovieHumanTrunkFeature, IAutoMovieLoftRelief } from "@automovie/interface";
import { humanScapularMassFeature } from "./humanScapularMassFeature";
import { humanTrunkReliefNetFromFeature } from "../../trunk/trunk-relief-net/humanTrunkReliefNetFromFeature";
import { humanTrunkReliefNetMirror } from "../../trunk/trunk-relief-net/humanTrunkReliefNetMirror";


/**
 * Both masses' windows.
 *
 * @param input The centre, the wall's tangent and the sizes.
 * @returns The left and the right window.
 */
export function humanScapularMassCreate(
  input: IAutoMovieHumanScapularMass.IInput,
): IAutoMovieLoftRelief[] {
  const mass: IAutoMovieHumanTrunkFeature = humanScapularMassFeature(input);
  const o: [number, number, number] = mass.frame.origin;
  const stations = {
    start: o[1] + mass.reach.v[0],
    end: o[1] + mass.reach.v[1],
  };

  // On the back the phase falls as the lateral place rises.
  function lateralOf(u: number): number {
    return o[2] + u * mass.frame.lateral[2];
  }
  const edges: number[] = [
    input.phaseOf(lateralOf(mass.reach.u[0])),
    input.phaseOf(lateralOf(mass.reach.u[1])),
  ];
  const phases = { start: Math.min(...edges), end: Math.max(...edges) };
  const apex = {
    station: (o[1] - stations.start) / (stations.end - stations.start),
    phase:
      (input.phaseOf(o[2]) - phases.start) / (phases.end - phases.start),
  };
  const left: IAutoMovieLoftRelief = humanTrunkReliefNetFromFeature(
    "trunk.scapula.left",
    mass,
    { stations, phases, apex },
    input.base,
  );

  return [
    left,
    humanTrunkReliefNetMirror(left, "trunk.scapula.right"),
  ];
}
