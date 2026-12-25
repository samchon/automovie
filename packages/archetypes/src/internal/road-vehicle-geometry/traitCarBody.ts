import type { ICarBody } from "./ICarBody";
import type { ICarTraits } from "./ICarTraits";

/** The traits that a body's parts share. */
export function traitCarBody(body: ICarBody): ICarTraits {
  const { rows, rear } = body;
  return {
    rows,
    rear,
    parted: rear === "room" || rear === "bed",
    sliding: body.rear === "room" && body.slidingDoor,
    // A load room keeps the doors ahead of its wheels.
    passes: rows === 2 && rear !== "room",
  };
}
