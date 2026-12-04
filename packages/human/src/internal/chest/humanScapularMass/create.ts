import type { IAutoMovieHumanScapularMass, IAutoMovieHumanTrunkFeature, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkReliefNet } from "../../../generation/AutoMovieHumanTrunkReliefNet";

import { feature } from "./feature";

export function create(
  input: IAutoMovieHumanScapularMass.IInput,
): IAutoMovieLoftRelief[] {
  const mass: IAutoMovieHumanTrunkFeature = feature(input);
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
  const left: IAutoMovieLoftRelief = AutoMovieHumanTrunkReliefNet.fromFeature(
    "trunk.scapula.left",
    mass,
    { stations, phases, apex },
    input.base,
  );

  return [
    left,
    AutoMovieHumanTrunkReliefNet.mirror(left, "trunk.scapula.right"),
  ];
}
