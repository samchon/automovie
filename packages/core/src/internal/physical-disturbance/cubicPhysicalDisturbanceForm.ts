import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { constantPhysicalDisturbanceForm } from "./constantPhysicalDisturbanceForm";

export function cubicPhysicalDisturbanceForm(
  start: number,
  duration: number,
  from: AutoMovieCorePhysicalIcpPlannerTools.IState,
  to: AutoMovieCorePhysicalIcpPlannerTools.IState,
): AutoMovieCorePhysicalDisturbanceForm.IForm[] {
  if (duration <= 0) return constantPhysicalDisturbanceForm(start, to.position);
  const T: number = duration;
  function axis(
    z0: number,
    v0: number,
    z1: number,
    v1: number,
  ): [number, number, number, number] {
    return [
      z0,
      v0,
      (3 * (z1 - z0)) / (T * T) - (2 * v0 + v1) / T,
      (2 * (z0 - z1)) / (T * T * T) + (v0 + v1) / (T * T),
    ];
  }
  const x: [number, number, number, number] = axis(
    from.position.x,
    from.velocity.x,
    to.position.x,
    to.velocity.x,
  );
  const z: [number, number, number, number] = axis(
    from.position.z,
    from.velocity.z,
    to.position.z,
    to.velocity.z,
  );
  return [
    {
      kind: "poly",
      start,
      a: [
        { x: x[0], z: z[0] },
        { x: x[1], z: z[1] },
        { x: x[2], z: z[2] },
        { x: x[3], z: z[3] },
      ],
    },
    ...constantPhysicalDisturbanceForm(start + T, to.position),
  ];
}
