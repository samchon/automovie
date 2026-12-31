import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";

/** A level pole ahead from the middle of the front end of a chest's frame. */
export function cartFramePole(paint: CartPaint): ICartOutfit {
  const { poleLength, wheelDiameter, frameHeight } = CART_SIZE;
  const height: PartMeasure = times(0.5, plus(wheelDiameter, frameHeight));
  const from: PartMeasure = minus(CART_SIZE.length, CART_SIZE.frameRear);
  return {
    solids: {
      pole: tubeSolid(
        "ash",
        [times(0.5, CART_SIZE.poleDiameter), 0],
        poleLength,
        [0, height, from],
        { ...BY_VOLUME, color: paint.wood, turn: facing("+z") },
      ),
    },
    sites: { coupling: pointContact([0, height, plus(from, poleLength)], facing("+y")) },
  };
}
