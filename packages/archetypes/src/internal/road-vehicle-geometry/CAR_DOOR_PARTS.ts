/**
 * Each hinged door's name in part ids, as the front doors' were before the
 * rear doors came.
 */
export const CAR_DOOR_PARTS: Readonly<
  Record<"driver" | "passenger" | "rearLeft" | "rearRight", string>
> = {
  driver: "driver",
  passenger: "passenger",
  rearLeft: "rear-left",
  rearRight: "rear-right",
};
