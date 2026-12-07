import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { IPhysicalDisturbanceFormCenterError } from "./IPhysicalDisturbanceFormCenterError";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormParticular } from "./preparePhysicalDisturbanceFormParticular";

export function preparePhysicalDisturbanceFormCenter(
  piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece,
  omega: number,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  const particular: (
    t: number,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor = preparePhysicalDisturbanceFormParticular(
    piece.form,
    omega,
  );
  const { start }: AutoMovieEnginePhysicalDisturbanceForm.IPiece = piece;
  const errors: readonly IPhysicalDisturbanceFormCenterError[] = piece.errors.map(
    (error: AutoMovieEnginePhysicalDisturbanceForm.IPieceError): IPhysicalDisturbanceFormCenterError => ({
      b: error.b,
      rate: error.rate,
      gain: omega / (omega - error.rate),
    }),
  );
  function at(u: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    let c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = particular(
      start + u,
    );
    for (const error of errors)
      c = addPhysicalDisturbanceForm(c, error.b, error.gain * Math.exp(-error.rate * u));
    return c;
  }
  const homogeneous: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
    piece.c0,
    at(0),
    -1,
  );
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => {
    const u: number = t - start;
    return addPhysicalDisturbanceForm(at(u), homogeneous, Math.exp(-omega * u));
  };
}
