import { VEHICLE_ROLL_PIECES } from "./VEHICLE_ROLL_PIECES";

/**
 * The trajectory's knots with each interval cut into `PIECES` equal pieces:
 * the grid every integral and crossing search on a trajectory runs over.
 */
export function sampleVehicleRollGrid(knots: readonly number[]): number[] {
  const edges: number[] = [knots[0]!];
  for (let i: number = 1; i < knots.length; ++i) {
    const start: number = knots[i - 1]!;
    const end: number = knots[i]!;
    for (let step: number = 1; step < VEHICLE_ROLL_PIECES; ++step)
      edges.push(start + ((end - start) * step) / VEHICLE_ROLL_PIECES);
    edges.push(end);
  }
  return edges;
}
