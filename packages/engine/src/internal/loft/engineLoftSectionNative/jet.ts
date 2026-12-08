import type {
  IAutoMovieConicArcField,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftViewRead,
  IAutoMovieViewChain,
  IAutoMovieViewConic,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewSectionField } from "../../../geometry/AutoMovieEngineViewSectionField";
import { AutoMovieEngineViewSectionReading } from "../../../geometry/AutoMovieEngineViewSectionReading";
import type { Reader } from "./Reader";
import { cartesianJet } from "./cartesianJet";
import { controls } from "./controls";
import { declares } from "./declares";
import { lists } from "./lists";
import { locate } from "./locate";
import { met } from "./met";
import { need } from "./need";
import { towards } from "./towards";
import { direction } from "./types/direction";
import { reader } from "./types/reader";

/** Prepare a native section's second-order jet reader. */
export function jet(
  inputs: IAutoMovieLoftViewRead.IJets,
): (phi: number) => IAutoMovieLoftSectionJet {
  if (declares(inputs)) {
    const read: Reader = reader(
      need(
        controls(
          inputs.extents,
          inputs.shoulders,
          inputs.touch,
          need(lists(inputs.splits, inputs.pieces)),
        ),
      ),
    );
    return (phi: number): IAutoMovieLoftSectionJet => {
      const at: IAutoMovieViewChain.IReading = met(read, phi);
      return cartesianJet(towards(at.point), at.radial);
    };
  }
  const source:
    | IAutoMovieViewSectionField.IPrepared
    | IAutoMovieConicArcField.IFailure =
    AutoMovieEngineViewSectionField.prepare(inputs.extents, inputs.shoulders);
  if (!source.success)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native physical source2: ${source.detail}`,
    );

  /**
   * Successful metadata validation of these unexposed, copied numeric
   * records.
   */
  let verified: boolean = false;
  return (phi: number): IAutoMovieLoftSectionJet => {
    const ray: IAutoMovieViewConic.IRay = locate(source.geometry, phi);
    const fault: string | null = verified
      ? null
      : AutoMovieEngineViewSectionReading.validate(source);
    if (fault === null) verified = true;
    const radial: IAutoMovieViewSectionField.IRead =
      fault === null
        ? AutoMovieEngineViewSectionReading.evaluate(source, ray)
        : { success: false, detail: fault };
    if (!radial.success)
      throw new AutoMovieEngineLoftAdmissionError(
        `Native physical source2: ${radial.detail}`,
      );
    return cartesianJet(direction(ray), radial.value);
  };
}
