import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";

/** Capture each bounded coordinate and its original slot among the free ones. */
export function prepareHumanArmBoundedCoordinates(
  c: Pick<HumanArmTrajectoryModel.IContext, "bounds">,
  arm: number,
  free: readonly number[],
): IBoundedCoordinate[] {
  return free.flatMap((d: number, f: number): IBoundedCoordinate[] => {
    const bound: [number, number] | null | undefined = c.bounds[arm]![d];
    return bound === null || bound === undefined
      ? []
      : [{ d, f, low: bound[0], high: bound[1] }];
  });
}

interface IBoundedCoordinate {
  d: number;
  f: number;
  low: number;
  high: number;
}
