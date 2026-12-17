import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

export function preparePhysicalDisturbanceFormCapture(
  piece: AutoMovieCorePhysicalDisturbanceForm.IPiece,
  omega: number,
): (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const value: (
    t: number,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IState = preparePhysicalDisturbanceFormValue(
    piece.form,
    omega,
  );
  const { start, errors }: AutoMovieCorePhysicalDisturbanceForm.IPiece = piece;
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState => {
    const base: AutoMovieCorePhysicalIcpPlannerTools.IState = value(t);
    const u: number = t - start;
    let position: AutoMovieCorePhysicalIcpPlannerTools.IFloor = base.position;
    let velocity: AutoMovieCorePhysicalIcpPlannerTools.IFloor = base.velocity;
    for (const error of errors) {
      const decay: number = Math.exp(-error.rate * u);
      position = addPhysicalDisturbanceForm(position, error.b, decay);
      velocity =
        addPhysicalDisturbanceForm(velocity, error.b, -error.rate * decay);
    }
    return { position, velocity };
  };
}
