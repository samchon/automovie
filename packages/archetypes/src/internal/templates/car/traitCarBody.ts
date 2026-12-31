import type { ICarBody } from "./ICarBody";
import type { ICarTraits } from "./ICarTraits";

/** Derive structural traits shared across body layout, laws and symmetries. */
export function traitCarBody(body: ICarBody): ICarTraits {
  const { rows, rear } = body;
  return {
    rows,
    rear,
    parted: rear === "room" || rear === "bed",
    sliding: body.rear === "room" && body.slidingDoor,
    passes: rows === 2 && rear !== "room",
  };
}
