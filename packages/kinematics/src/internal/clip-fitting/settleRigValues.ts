import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { divideValue } from "../least-work/divideValue";
import type { ClipFindingReport } from "./ClipFindingReport";
import { findRigCoordinates } from "./findRigCoordinates";
import type { nameRigCoordinate } from "./nameRigCoordinate";
import { readRigNumber } from "./readRigNumber";

/**
 * Bring the values of the compared pose into plain ones of single coordinates.
 *
 * A share is divided as a staging divides it. One that names nothing and one that does not
 * follow from the rig are left out, and their coordinates stand at rest.
 *
 * @param body The body that has the rig.
 */
export function settleRigValues(
  rig: IAutoMovieResolvedRig,
  body: string,
  stated: readonly IAutoMovieStagingValue[],
  tell: ClipFindingReport,
  coordinateName: ReturnType<typeof nameRigCoordinate>,
): readonly IAutoMovieStagingValue[] {
  if (!stated.length) return [];
  const resolve = findRigCoordinates(rig);
  const cache = { resolve };
  return stated.flatMap((
    { of, axis, value },
    index,
  ): readonly IAutoMovieStagingValue[] => {
    const segments: readonly (string | number)[] = ["map", "place", "values", index];
    const found = resolve(axis === undefined ? { of } : { of, axis });
    if (!found) {
      tell({
        kind: "reference", segments, value: axis === undefined ? of : `${of}.${axis}`, expected: "One coordinate or a share of the rig",
        reason: "The rig has no such coordinate, or the joint has several and no axis is named. The value is left out.", fix: "Name a joint with its axis, a share or a channel.",
      });
      return [];
    }
    const whole: number | null = readRigNumber(rig, body, value, cache);
    if (whole === null) {
      tell({
        kind: "unsupported", segments: [...segments, "value"], value: typeof value === "number" ? value : value.type, expected: "A number that follows from the rig",
        reason: "The compared pose is read before any staging, so no seed, no weight, no manner and no other body is known. The rest value counts.", fix: "State the value itself.",
      });
      return [];
    }
    const { coordinates, shares } = found;
    const divided: ReturnType<typeof divideValue> = divideValue(rig, { coordinates: Int32Array.from(coordinates), shares: shares && Float64Array.from(shares) }, whole, null);
    if (typeof divided === "string") tell({
      kind: "missing", segments, value: of, expected: "A share whose parts all state their comfort, or none",
      reason: `${divided} The value is laid in even parts.`, fix: "State the shares, or the comfort of each part.",
    }, "warning");
    return coordinates.map((coordinate, part) => ({
      ...coordinateName(coordinate),
      value: typeof divided === "string" ? whole / coordinates.length : divided.values[part]!,
    }));
  });
}
