import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFormValue(
  form: AutoMovieCorePhysicalDisturbanceForm.IForm,
  omega: number,
): (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const { start }: AutoMovieCorePhysicalDisturbanceForm.IForm = form;
  if (form.kind === "exp") {
    const { q, r }: AutoMovieCorePhysicalDisturbanceForm.IFormExp = form;
    return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState => {
      const grow: number = Math.exp(omega * (t - start));
      return {
        position: addPhysicalDisturbanceForm(q, r, grow),
        velocity: scaledPhysicalDisturbanceForm(r, omega * grow),
      };
    };
  }
  const [a0, a1, a2, a3] = form.a;
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState => {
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
