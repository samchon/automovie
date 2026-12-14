import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";

/** Bound the placed probes belonging to one audit part. */
export function humanArmTrajectoryProbeBox(
  placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">,
  probes: readonly number[],
): HumanArmTrajectoryBox {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
    placed.probes;
  for (let i: number = 0; i < probes.length; ++i) {
    const entry: readonly [IAutoMovieVector3, number] =
      placedProbes[probes[i]!]!;
    const p: IAutoMovieVector3 = entry[0];
    const r: number = entry[1];
    const lx: number = p.x - r;
    const ly: number = p.y - r;
    const lz: number = p.z - r;
    const ux: number = p.x + r;
    const uy: number = p.y + r;
    const uz: number = p.z + r;
    if (lx < minX) minX = lx;
    if (ly < minY) minY = ly;
    if (lz < minZ) minZ = lz;
    if (ux > maxX) maxX = ux;
    if (uy > maxY) maxY = uy;
    if (uz > maxZ) maxZ = uz;
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}
