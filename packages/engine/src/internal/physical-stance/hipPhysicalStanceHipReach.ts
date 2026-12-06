import type { AutoMovieEnginePhysicalStanceHip } from "../../physics/AutoMovieEnginePhysicalStanceHip";

export function hipPhysicalStanceHipReach(input: AutoMovieEnginePhysicalStanceHip.IHipReachInput): number {
  if (input.torque <= 0 || input.inertia <= 0 || input.angle <= 0) return 0;
  const half: number = Math.sqrt(
    (input.angle * input.inertia) / input.torque,
  );
  return (
    (input.torque / (input.mass * input.gravity)) *
    (1 - Math.exp(-input.omega * half)) ** 2
  );
}
