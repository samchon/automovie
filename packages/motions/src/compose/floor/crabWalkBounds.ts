import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieBodyMeasure,
  IAutoMovieBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export namespace crabWalkBounds {
  /*
   * What the crab walk's body can hold: the pelvis heights its bent arms and legs
   * reach, and the trunk extension its spine and chest allow.
   */

  /*
   * The trunk's bones that arch, from the pelvis up.
   */
  export const CRAB_WALK_BOUNDS_TRUNK: readonly AutoMovieHumanoidBone[] = [
    "spine",
    "chest",
    "upperChest",
  ];

  /*
   * The lowest pelvis height, statures: authored.
   */
  export const CRAB_WALK_BOUNDS_LOWEST: number = 0.1;

  /*
   * The highest pelvis height, hip heights: authored.
   */
  export const CRAB_WALK_BOUNDS_HIGHEST: number = 0.6;

  /*
   * What the arch reads of a body: its trunk bones' constraints.
   */
  export interface ICrabWalkBoundsBones {
    /*
     * The rig's bones by name.
     */
    bones: readonly (Pick<IAutoMovieBone, "constraint"> | undefined)[];
  }

  /*
   * The pelvis's height over the floor.
   * Parameter measure: The body's stature and hip height.
   * Returns: The reader of the height, metres, at the authored height, statures.
   * It refuses on `height` below `LOWEST` statures or above `HIGHEST` hip
   * heights.
   */
  export function prepareCrabWalkBoundsHeight(
    measure: Pick<IAutoMovieBodyMeasure, "stature" | "hipHeight">,
  ): (share: number) => number {
    const lowest: number = CRAB_WALK_BOUNDS_LOWEST * measure.stature;
    const highest: number = CRAB_WALK_BOUNDS_HIGHEST * measure.hipHeight;
    return (share: number): number => {
      const metres: number = share * measure.stature;
      if (metres < lowest || metres > highest)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "height",
          value: share,
          feasible: {
            kind: "range",
            unit: "stature",
            minimum: CRAB_WALK_BOUNDS_LOWEST,
            maximum: highest / measure.stature,
          },
          reason:
            "the bent arms and legs hold the pelvis only within this height",
          fix: "give a pelvis height inside the range",
        });
      return metres;
    };
  }

  /*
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

  /*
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
}
