import type { IHandPlace } from "../../gesture/IHandPlace";

/** A fist drawn back beside the hip, the palm up. */
export const DRAWN_FIST: IHandPlace = {
  from: { side: "hip" },
  out: 0.15,
  up: 0.35,
  fingers: { x: 0, y: 0, z: 1 },
  palm: { x: 0, y: 1, z: 0 },
};
