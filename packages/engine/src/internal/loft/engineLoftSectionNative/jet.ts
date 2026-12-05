import type { IAutoMovieConicArcField, IAutoMovieLoftSectionJet, IAutoMovieLoftSectionPhase, IAutoMovieLoftViewRead, IAutoMovieViewChain, IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewSectionField } from "../../../geometry/AutoMovieEngineViewSectionField";
import { AutoMovieEngineViewSectionReading } from "../../../geometry/AutoMovieEngineViewSectionReading";

import type { Direction } from "./Direction";
import type { Reader } from "./Reader";
import { declares } from "./declares";
import { lists } from "./lists";
import { need } from "./need";
import { controls } from "./controls";
import { reader } from "./types/reader";
import { met } from "./met";
import { towards } from "./towards";
import { locate } from "./locate";
import { direction } from "./types/direction";
import { polarPhase } from "./polarPhase";
import { admit } from "./admit";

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

/**
 * Convert a radial Hessian along a ray to Cartesian vectors.
 *
 * The Hessian is `[r, s, phi, ss, sphi, phiphi]`.
 */
function cartesianJet(
  at: Direction,
  radial: readonly number[],
): IAutoMovieLoftSectionJet {
  const value: IAutoMovieLoftSectionPhase = polarPhase(at, [
    radial[0]!,
    radial[2]!,
    radial[5]!,
  ]);
  return admit({
    ...value,
    s: [radial[1]! * at.radial[0], radial[1]! * at.radial[1]],
    ss: [radial[3]! * at.radial[0], radial[3]! * at.radial[1]],
    st: [
      radial[4]! * at.radial[0] + radial[1]! * at.turn[0],
      radial[4]! * at.radial[1] + radial[1]! * at.turn[1],
    ],
  });
}
