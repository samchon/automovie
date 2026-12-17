import type {
  IAutoMovieFootfallPattern,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceHip } from "../../physics/dynamics/AutoMovieCorePhysicalStanceHip";
import { cross, dot, subtract } from "../vectors/vector3";
import type { IPhysicalStanceLimbHip } from "./IPhysicalStanceLimbHip";
import type { IPhysicalStanceLimbHipAxis } from "./IPhysicalStanceLimbHipAxis";
import type { IPhysicalStanceLimbHipRoom } from "./IPhysicalStanceLimbHipRoom";
import type { PhysicalStanceLimbHip } from "./PhysicalStanceLimbHip";
import { preparePhysicalStanceLimbHip } from "./preparePhysicalStanceLimbHip";

export function preparePhysicalStanceHipRoom(
  prepared: AutoMovieCorePhysicalStanceHip.IPrepareHipRoomInput,
): (
  input: AutoMovieCorePhysicalStanceHip.IHipRoomInput,
) => (
  axis: IAutoMovieVector3,
) => number {
  const hips: readonly PhysicalStanceLimbHip[] = prepared.stance.map(
    (limb: IAutoMovieFootfallPattern.ILimb): PhysicalStanceLimbHip =>
      preparePhysicalStanceLimbHip(prepared.profile, limb),
  );
  return (
    input: AutoMovieCorePhysicalStanceHip.IHipRoomInput,
  ): ((
    axis: IAutoMovieVector3,
  ) => number) => {
    const feet: readonly (readonly IPhysicalStanceLimbHipRoom[])[] = input.stance.map(
      (
        foot: AutoMovieCorePhysicalStanceHip.IHipRoomInputStanceItem,
      ): IPhysicalStanceLimbHipRoom[] => {
        const hip: IPhysicalStanceLimbHip | undefined = hips[foot.limb]!(input.segments);
        if (!hip) return [];
        const moment: IAutoMovieVector3 = cross(
          subtract(foot.point, hip.pivot),
          { x: 0, y: 1, z: 0 },
        );
        return hip.axes.map((
          entry: IPhysicalStanceLimbHipAxis,
        ): IPhysicalStanceLimbHipRoom => {
          const taken: number =
            -foot.force * dot(entry.axis, moment);
          return {
            axis: entry.axis,
            room: Math.max(
              0,
              (taken > 0 ? entry.maximum : entry.reverse) - Math.abs(taken),
            ),
          };
        });
      },
    );
    return (axis: IAutoMovieVector3): number =>
      feet.reduce(
        (sum: number, foot: readonly IPhysicalStanceLimbHipRoom[]): number =>
          sum +
          foot.reduce(
            (total: number, entry: IPhysicalStanceLimbHipRoom): number =>
              total +
              entry.room *
                Math.abs(dot(entry.axis, axis)),
            0,
          ),
        0,
      );
  };
}
