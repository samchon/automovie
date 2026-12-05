import type { IAutoMovieLoftSectionNative, IAutoMovieLoftViewRead, IAutoMovieViewChain, IAutoMovieViewConic } from "@automovie/interface";

import { declares } from "./declares";
import { need } from "./need";
import { valued } from "./valued";
import { section } from "./section";
import { reader } from "./types/reader";
import { chainPoint } from "./chainPoint";
import { chainPhase } from "./chainPhase";
import { phaseFrom } from "./phaseFrom";
import { pointFrom } from "./pointFrom";
import { prepare } from "./prepare";

/** Prepare a native section's point and phase readers. */
export function curve(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieLoftSectionNative.ICurve {
  if (declares(inputs)) {
    const input: IAutoMovieViewChain.IFieldInput = need(valued(inputs));
    return {
      point: chainPoint(section(input)),
      phase: chainPhase(reader(input)),
    };
  }
  const geometry: IAutoMovieViewConic.ICurve = prepare(inputs);
  return { point: pointFrom(geometry), phase: phaseFrom(geometry) };
}
