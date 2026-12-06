import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

export function preparePhysicalDisturbanceFormCapture(
  piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece,
  omega: number,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const value: (
    t: number,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState = preparePhysicalDisturbanceFormValue(
    piece.form,
    omega,
  );
  const { start, errors }: AutoMovieEnginePhysicalDisturbanceForm.IPiece = piece;
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
    const base: AutoMovieEnginePhysicalIcpPlannerTools.IState = value(t);
    const u: number = t - start;
    let position: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = base.position;
    let velocity: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = base.velocity;
    for (const error of errors) {
      const decay: number = Math.exp(-error.rate * u);
      position = addPhysicalDisturbanceForm(position, error.b, decay);
      velocity = addPhysicalDisturbanceForm(velocity, error.b, -error.rate * decay);
    }
    return { position, velocity };
  };
}
