import type {
  IAutoMovieLoftViewRead,
  IAutoMoviePolarSector,
  IAutoMovieViewChain,
  IAutoMovieViewConic,
} from "@automovie/interface";

import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";
import type { Reader } from "./Reader";
import { declares } from "./declares";
import { met } from "./met";
import { need } from "./need";
import { prepare } from "./prepare";
import { reader } from "./types/reader";
import { valued } from "./valued";

/** Prepare a native section's radius jet reader. */
export function radial(
  inputs: IAutoMovieLoftViewRead.IValues,
): (phi: number) => IAutoMoviePolarSector.Jet {
  if (declares(inputs)) {
    const read: Reader = reader(need(valued(inputs)));
    return (phi: number): IAutoMoviePolarSector.Jet => {
      const at: IAutoMovieViewChain.IReading = met(read, phi);
      return [at.radial[0], at.radial[2], at.radial[5]];
    };
  }
  const geometry: IAutoMovieViewConic.ICurve = prepare(inputs);
  return (phi: number): IAutoMoviePolarSector.Jet =>
    AutoMovieEngineViewConic.radius(geometry, phi);
}
