import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFormValue(
  form: AutoMovieEnginePhysicalDisturbanceForm.IForm,
  omega: number,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const { start }: AutoMovieEnginePhysicalDisturbanceForm.IForm = form;
  if (form.kind === "exp") {
    const { q, r }: AutoMovieEnginePhysicalDisturbanceForm.IFormExp = form;
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
      const grow: number = Math.exp(omega * (t - start));
      return {
        position: addPhysicalDisturbanceForm(q, r, grow),
        velocity: scaledPhysicalDisturbanceForm(r, omega * grow),
      };
    };
  }
  const [a0, a1, a2, a3] = form.a;
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
    const u: number = t - start;
    return {
      position: {
        x: a0.x + u * (a1.x + u * (a2.x + u * a3.x)),
        z: a0.z + u * (a1.z + u * (a2.z + u * a3.z)),
      },
      velocity: {
        x: a1.x + u * (2 * a2.x + 3 * u * a3.x),
        z: a1.z + u * (2 * a2.z + 3 * u * a3.z),
      },
    };
  };
}
