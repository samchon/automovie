import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";

export function preparePhysicalIcpPlannerToolsCubic(
  cubic: AutoMovieCorePhysicalIcpPlannerTools.ICubic,
): (
  t: number,
) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const T: number = cubic.duration;
  const instant: boolean = Math.abs(T) <= Number.MIN_VALUE;
  function axis(
    z0: number,
    v0: number,
    z1: number,
    v1: number,
  ): (t: number) => [number, number] {
    const a2: number = ((3 * (z1 - z0)) / T - 2 * v0 - v1) / T;
    const a3: number = ((2 * (z0 - z1)) / T + v0 + v1) / (T * T);
    const b2: number = 2 * a2;
    const b3: number = 3 * a3;
    return (t: number): [number, number] => [
      z0 + v0 * t + a2 * t * t + a3 * t * t * t,
      v0 + b2 * t + b3 * t * t,
    ];
  }
  const atX: (t: number) => [number, number] = axis(
    cubic.initial.x,
    cubic.initialVelocity.x,
    cubic.final.x,
    cubic.finalVelocity.x,
  );
  const atZ: (t: number) => [number, number] = axis(
    cubic.initial.z,
    cubic.initialVelocity.z,
    cubic.final.z,
    cubic.finalVelocity.z,
  );
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState => {
    if (t < 0.0)
      return { position: { ...cubic.initial }, velocity: { x: 0, z: 0 } };
    if (t > T)
      return { position: { ...cubic.final }, velocity: { x: 0, z: 0 } };
    if (instant)
      return {
        position: { ...cubic.initial },
        velocity: { ...cubic.initialVelocity },
      };
    const [x, vx] = atX(t);
    const [z, vz] = atZ(t);
    return { position: { x, z }, velocity: { x: vx, z: vz } };
  };
}
