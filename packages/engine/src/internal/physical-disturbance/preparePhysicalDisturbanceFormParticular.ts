import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFormParticular(
  form: AutoMovieEnginePhysicalDisturbanceForm.IForm,
  omega: number,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
  const { start }: AutoMovieEnginePhysicalDisturbanceForm.IForm = form;
  if (form.kind === "exp") {
    const { q, r }: AutoMovieEnginePhysicalDisturbanceForm.IFormExp = form;
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
      addPhysicalDisturbanceForm(q, r, Math.exp(omega * (t - start)) / 2);
  }
  const [a0, a1, a2, a3] = form.a;
  function axis(
    c0: number,
    c1: number,
    c2: number,
    c3: number,
  ): (u: number) => number {
    const b2: number = c2 - (3 * c3) / omega;
    const b1: number = c1 - (2 * c2) / omega + (6 * c3) / (omega * omega);
    const b0: number =
      c0 -
      c1 / omega +
      (2 * c2) / (omega * omega) -
      (6 * c3) / (omega * omega * omega);
    return (u: number): number => c3 * u * u * u + b2 * u * u + b1 * u + b0;
  }
  const x: (u: number) => number = axis(a0.x, a1.x, a2.x, a3.x);
  const z: (u: number) => number = axis(a0.z, a1.z, a2.z, a3.z);
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => {
    const u: number = t - start;
    return { x: x(u), z: z(u) };
  };
}
