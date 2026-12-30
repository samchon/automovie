import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { refuseWay } from "../path-laying/refuseWay";
import type { IRoller } from "./IRoller";
import { openCoordinates } from "./openCoordinates";
import { readRoller } from "./readRoller";

/**
 * Tell what a relation may turn, `null` where nothing in it rolls.
 *
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17–32 (1988)](https://doi.org/10.1177/027836498800700302): rolling contact kinematic constraint identification of free spin and steering coordinates.
 */
export function readRolling({
  staging, statement, stated,
}: AutoMovieKinematicsSurfaceRolling.IAsked): IAutoMovieStagingResult<AutoMovieKinematicsSurfaceRolling.IRolling | null> {
  const roller: IRoller | string | null = readRoller(staging, statement);
  if (roller === null) return { success: true, value: null };
  if (typeof roller === "string")
    return refuseWay("AutoMovieKinematicsSurfaceRolling.read", {
      kind: "unsupported", value: null, expected: "Two carried surfaces, one of which can roll", reason: roller,
      fix: "Name sites on links or pin the points that determine the rolling site's position and orientation to one link.",
    }, ["statements", statement]);
  const { pair: { flat, round }, spin, steer, trail, heads, tumbles } = roller;
  if (round.body < 0)
    return { success: true, value: { body: -1, flat: flat.body, coordinates: new Int32Array(0), driven: false, steers: false, heads, tumbles } };
  const taken = new Set<number>();
  for (const one of stated) if (one.body === round.body) taken.add(one.coordinate);
  const asked: number[] = [];
  if (spin >= 0) asked.push(spin);
  if (steer >= 0) asked.push(steer);
  const coordinates: readonly number[] = openCoordinates(
    staging.bodies[round.body]!.rig,
    asked,
    taken,
  );
  const has = (axis: number): boolean =>
    axis >= 0 && (coordinates[0] === axis || coordinates[1] === axis);
  return {
    success: true,
    value: {
      body: round.body,
      flat: flat.body,
      coordinates: Int32Array.from(coordinates),
      heads,
      tumbles,
      driven: spin >= 0 && !has(spin),
      steers: has(steer) && trail <= staging.staging.tolerance.distance,
    },
  };
}
