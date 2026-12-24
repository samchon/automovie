import type { IAutoMovieMotionSupportPlane } from "@automovie/interface";

/** The floor under loose bodies as the plane the compiler takes. */
export function floorPlane(
  floor: floorPlane.Floor,
  contact: Pick<IAutoMovieMotionSupportPlane, "friction" | "restitution"> = {},
): IAutoMovieMotionSupportPlane {
  return {
    ...(typeof floor === "number"
      ? { point: { x: 0, y: floor, z: 0 }, normal: { x: 0, y: 1, z: 0 } }
      : { point: floor.point, normal: floor.normal }),
    ...contact,
  };
}

/** Companion types of {@link floorPlane}. */
export namespace floorPlane {
  /**
   * A level floor by its world height in metres, or any plane by a point of it and
   * its upward normal.
   *
   * @todo Waits for bodies that land, slide and rest on a sloped plane. Until then
   *   the compiler refuses a slope under pieces, a rolling delivery, a thrown ball
   *   and a falling plate.
   */
  export type Floor = number | Pick<IAutoMovieMotionSupportPlane, "point" | "normal">;
}
