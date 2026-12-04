import type { IAutoMovieLoftSectionPhase, IAutoMovieLoftViewRead } from "@automovie/interface";

import { declares } from "./declares";
import { need } from "./need";
import { valued } from "./valued";
import { reader } from "./types/reader";
import { chainPhase } from "./chainPhase";
import { phaseFrom } from "./phaseFrom";
import { prepare } from "./prepare";

export function phase(
  inputs: IAutoMovieLoftViewRead.IValues,
): (phi: number) => IAutoMovieLoftSectionPhase {
  if (declares(inputs)) return chainPhase(reader(need(valued(inputs))));
  return phaseFrom(prepare(inputs));
}
