import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import type { IPhysicalDisturbanceFormCenterError } from "./IPhysicalDisturbanceFormCenterError";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormParticular } from "./preparePhysicalDisturbanceFormParticular";

export function preparePhysicalDisturbanceFormCenter(
  piece: AutoMovieCorePhysicalDisturbanceForm.IPiece,
  omega: number,
): (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  const particular: (
    t: number,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor = preparePhysicalDisturbanceFormParticular(
    piece.form,
    omega,
  );
  const { start }: AutoMovieCorePhysicalDisturbanceForm.IPiece = piece;
  const errors: readonly IPhysicalDisturbanceFormCenterError[] = piece.errors.map(
    (
      error: AutoMovieCorePhysicalDisturbanceForm.IPieceError,
    ): IPhysicalDisturbanceFormCenterError => ({
      b: error.b,
      rate: error.rate,
      gain: omega / (omega - error.rate),
    }),
  );
  function at(u: number): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
    let c: AutoMovieCorePhysicalIcpPlannerTools.IFloor = particular(start + u);
    for (const error of errors)
      c =
        addPhysicalDisturbanceForm(c, error.b, error.gain * Math.exp(-error.rate * u));
    return c;
  }
  const homogeneous: AutoMovieCorePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
    piece.c0,
    at(0),
    -1,
  );
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IFloor => {
    const u: number = t - start;
    return addPhysicalDisturbanceForm(at(u), homogeneous, Math.exp(-omega * u));
  };
}
