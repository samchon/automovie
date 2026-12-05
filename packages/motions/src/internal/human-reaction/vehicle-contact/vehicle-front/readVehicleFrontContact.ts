import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IVehicleFront } from "./IVehicleFront";
import type { IVehicleFrontLegs } from "./IVehicleFrontLegs";
import { VEHICLE_FRONT_CONTACT_STEP } from "./VEHICLE_FRONT_CONTACT_STEP";

/**
 * The first film second the car's leading face reaches the legs.
 *
 * The face must reach them within its width along its trajectory.
 *
 * @param reader The car.
 * @param front The car's front.
 * @param legs Where the legs stand.
 * @param from The first film second searched.
 * @param to The last film second searched.
 * @returns The contact's film second, or undefined when the trajectory never
 *   meets the legs.
 */
export function readVehicleFrontContact(
  reader: IAutoMovieMotionHumanPropReader,
  front: IVehicleFront,
  legs: IVehicleFrontLegs,
  from: number,
  to: number,
): number | undefined {
  const met: (t: number) => boolean = prepareMet(reader, front, legs);
  if (met(from)) return from;
  let before: number = from;
  for (let t: number = from + VEHICLE_FRONT_CONTACT_STEP; t <= to + 1e-9; t += VEHICLE_FRONT_CONTACT_STEP) {
    if (!met(t)) {
      before = t;
      continue;
    }
    let lo: number = before;
    let hi: number = t;
    for (let k: number = 0; k < 40; k++) {
      const mid: number = (lo + hi) / 2;
      if (met(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }
  return undefined;
}

/**
 * Prepare whether the car's leading face meets the legs by a film second.
 *
 * @param reader The car.
 * @param front The car's front.
 * @param legs Where the legs stand.
 * @returns The reader of whether the legs are met, by film seconds.
 */
function prepareMet(
  reader: IAutoMovieMotionHumanPropReader,
  front: IVehicleFront,
  legs: IVehicleFrontLegs,
): (t: number) => boolean {
  const behind: number = front.front - front.length;
  const across: number = front.half + legs.spread;
  return (t: number): boolean => {
    const frame: IAutoMovieRigidTransform = reader.frame(t);
    const q: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(legs.hips, frame.position),
    );
    return (
      q.z - legs.depth <= front.front &&
      q.z + legs.depth >= behind &&
      Math.abs(q.x) <= across
    );
  };
}
