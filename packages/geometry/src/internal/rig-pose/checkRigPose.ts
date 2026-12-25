import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { roomOf } from "../rig-room/roomOf";
import type { INumberedRig } from "./INumberedRig";
import type { IRigPoseFault } from "./IRigPoseFault";
import { prepareRigNumbers } from "./prepareRigNumbers";
import { settleRigValues } from "./settleRigValues";

/**
 * Tell every value of a pose that the rig does not take as it is, with what counts instead, and
 * before them a rotation of the root that is not of unit length.
 *
 * The pose is drawn in any case. Of two values for one coordinate the last one is read.
 *
 * @param numberOf The reader of the names of this rig. Whoever checks many poses hands it on.
 */
export function checkRigPose(
  rig: INumberedRig,
  pose: Pick<IAutoMovieRigPose, "values"> & Partial<Pick<IAutoMovieRigPose, "root">>,
  numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(rig.coordinates),
): readonly IRigPoseFault[] {
  const values: Float64Array = settleRigValues(rig, pose, numberOf);
  const last: Map<number, number> = new Map();
  const numbers: readonly number[] = pose.values.map(({ coordinate }, index): number => {
    const number: number = numberOf(coordinate);
    if (number >= 0) last.set(number, index);
    return number;
  });
  const told = pose.values.flatMap(({ coordinate, value }, index): readonly IRigPoseFault[] => {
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
  if (!pose.root) return told;
  const { rotation } = pose.root;
  const length: number = AutoMovieGeometryMath.hypot(rotation.x, rotation.y, rotation.z, rotation.w);
  return Math.abs(length - 1) <= UNIT_TOLERANCE
    ? told
    : [{ reason: "root", rotation, length }, ...told];
}
