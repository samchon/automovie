import type {
  IAutoMovieLoftSectionPhase,
  IAutoMovieLoftViewRead,
} from "@automovie/interface";

import { chainPhase } from "./chainPhase";
import { declares } from "./declares";
import { need } from "./need";
import { phaseFrom } from "./phaseFrom";
import { prepare } from "./prepare";
import { reader } from "./types/reader";
import { valued } from "./valued";

/** Prepare a native section's point and phase derivative reader. */
export function phase(
  inputs: IAutoMovieLoftViewRead.IValues,
): (phi: number) => IAutoMovieLoftSectionPhase {
  if (declares(inputs)) return chainPhase(reader(need(valued(inputs))));
  return phaseFrom(prepare(inputs));
}
