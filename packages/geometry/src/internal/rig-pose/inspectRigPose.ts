import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { roomOf } from "../rig-room/roomOf";
import type { IFollowerOrder } from "./IFollowerOrder";
import type { INumberedRig } from "./INumberedRig";
import type { IRigPoseFault } from "./IRigPoseFault";
import { settleRigValues } from "./settleRigValues";

/** Settle the request once for faults, explicit overrides and subsequent placement. */
export function inspectRigPose(
  rig: INumberedRig,
  pose: Pick<IAutoMovieRigPose, "values"> & Partial<Pick<IAutoMovieRigPose, "root">>,
  numberOf: (name: IAutoMovieRigCoordinate) => number,
  orderOf?: (stated: ReadonlySet<number>) => IFollowerOrder,
): ISettledPose {
  const values: Float64Array = settleRigValues(rig, pose, numberOf, orderOf);
  const last: Map<number, number> = new Map();
  const numbers: readonly number[] = pose.values.map(
    ({ coordinate }, index): number => {
      const number: number = numberOf(coordinate);
      if (number >= 0) last.set(number, index);
      return number;
    },
  );
  const told = pose.values.flatMap((
    { coordinate, value },
    index,
  ): readonly IRigPoseFault[] => {
    const number: number = numbers[index]!;
    if (number < 0)
      return [
        { reason: "name", coordinate, value, taken: null, least: null, most: null, unit: null },
      ];
    const taken: number = values[number]!;
    if (last.get(number) !== index || taken === value) return [];
    const { least, most }: IAutoMovieRigRange = roomOf(rig, number, values);
    return [
      {
        reason: value < least || value > most ? "range" : "shared",
        coordinate,
        value,
        taken,
        least,
        most,
        unit: rig.coordinates[number]!.unit,
      },
    ];
  });
  if (pose.root) {
    const { rotation } = pose.root;
    const length: number = AutoMovieGeometryMath.hypot(
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    );
    if (Math.abs(length - 1) <= UNIT_TOLERANCE)
      return { values, faults: told, last };
    told.unshift({ reason: "root", rotation, length });
  }
  return { values, faults: told, last };
}

interface ISettledPose {
  readonly values: Float64Array;
  readonly faults: readonly IRigPoseFault[];
  readonly last: ReadonlyMap<number, number>;
}
