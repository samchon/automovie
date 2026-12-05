import type { ICrabWalkBoundsBones } from "./ICrabWalkBoundsBones";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieAngleRange,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The trunk's extension shared among its bones by the room each has (its
 * flexion range's extension side).
 * Parameter body: The body's bones.
 * Parameter degrees: The whole extension, degrees.
 * Returns: Each trunk bone's flexion, degrees, negative extending.
 * On `backbend` for more extension than the trunk
 * holds.
 */
export function crabWalkBoundsArch(
  body: ICrabWalkBoundsBones,
  degrees: number,
): IAutoMovieMotionHumanPosture["joints"] {
  const spine: number = extension(body.bones[AutoMovieEngineBoneIndex.spine]);
  const chest: number = extension(body.bones[AutoMovieEngineBoneIndex.chest]);
  const upperChest: number = extension(
    body.bones[AutoMovieEngineBoneIndex.upperChest],
  );
  const room: number = spine + chest + upperChest;
  if (degrees > room)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "backbend",
      value: true,
      feasible: { kind: "range", unit: "deg", minimum: 0, maximum: room },
      reason: `a full backbend arches the trunk by ${degrees} degrees; this body's spine and chest extend by ${room.toFixed(0)}`,
      fix: "crawl without the backbend",
    });
  return room > 0
    ? {
        spine: [(-degrees * spine) / room, 0, 0],
        chest: [(-degrees * chest) / room, 0, 0],
        upperChest: [(-degrees * upperChest) / room, 0, 0],
      }
    : {};
}

/**
 * How far a bone extends, degrees.
 */
function extension(
  bone: ICrabWalkBoundsBones["bones"][number],
): number {
  const flexion: IAutoMovieAngleRange | null | undefined =
    bone?.constraint?.flexion;
  return flexion === null || flexion === undefined
    ? 0
    : Math.max(0, -flexion.min);
}
