import type { IVector } from "./IVector.ts";
import { world } from "./world.ts";

/** The wish that a frame is at a place in the world at one moment. Its attitude is open. */
export function goalOnPlace<const Instant, const Frame>(
  id: string,
  at: Instant,
  frame: Frame,
  place: IVector,
  rank?: number,
) {
  return {
    type: "goal" as const, id, when: { type: "moment" as const, at }, ...(rank === undefined ? {} : { rank }),
    aim: {
      type: "frame" as const, in: world(), frame,
      hold: {
        x: { type: "held" as const, value: place.x },
        y: { type: "held" as const, value: place.y },
        z: { type: "held" as const, value: place.z },
        turnX: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const },
      },
    },
  };
}
