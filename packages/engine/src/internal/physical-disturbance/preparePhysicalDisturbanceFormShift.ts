import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFormShift(
  form: AutoMovieEnginePhysicalDisturbanceForm.IForm,
  omega: number,
): (start: number) => AutoMovieEnginePhysicalDisturbanceForm.IForm {
  const { start: origin }: AutoMovieEnginePhysicalDisturbanceForm.IForm = form;
  if (form.kind === "exp")
    return (start: number): AutoMovieEnginePhysicalDisturbanceForm.IForm => ({
      ...form,
      start,
      r: scaledPhysicalDisturbanceForm(form.r, Math.exp(omega * (start - origin))),
    });
  const [a0, a1, a2, a3] = form.a;
  function axis(
    u: number,
    c0: number,
    c1: number,
    c2: number,
    c3: number,
  ): [number, number, number, number] {
    return [
      c0 + u * (c1 + u * (c2 + u * c3)),
      c1 + u * (2 * c2 + 3 * u * c3),
      c2 + 3 * u * c3,
      c3,
    ];
  }
  return (start: number): AutoMovieEnginePhysicalDisturbanceForm.IForm => {
    const u: number = start - origin;
    const x: [number, number, number, number] = axis(
      u,
      a0.x,
      a1.x,
      a2.x,
      a3.x,
    );
    const z: [number, number, number, number] = axis(
      u,
      a0.z,
      a1.z,
      a2.z,
      a3.z,
    );
    return {
      kind: "poly",
      start,
      a: [
        { x: x[0], z: z[0] },
        { x: x[1], z: z[1] },
        { x: x[2], z: z[2] },
        { x: x[3], z: z[3] },
      ],
    };
  };
}
