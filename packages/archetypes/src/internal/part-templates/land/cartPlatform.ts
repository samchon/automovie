import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartStand } from "./ICartStand";

/**
 * A floor to stand on ahead of the axle, open behind, with a siding of leather round its front and
 * sides and a rim along the top of its front.
 */
export function cartPlatform(paint: CartPaint): ICartStand {
  const { floorWidth, floorDepth, floorBoard, railHeight, siding } = CART_SIZE;
  const foot: PartMeasure = times(0.5, CART_SIZE.wheelDiameter);
  const top: PartMeasure = plus(foot, floorBoard);
  const rim: PartMeasure = plus(top, railHeight);
  const waist: PartMeasure = plus(top, times(0.5, railHeight));
  const middle: PartMeasure = times(0.5, floorDepth);
  const side: PartMeasure = times(0.5, floorWidth);
  const rail: PartMeasure = times(0.5, CART_SIZE.railDiameter);
  const wood = { ...BY_VOLUME, color: paint.wood };
  const hide = { ...BY_VOLUME, color: paint.paint };
  // Each siding stands on an edge of the floor, half of it outside.
  return {
    solids: {
      floor: boxSolid(
        "ash",
        [floorWidth, floorBoard, floorDepth],
        [0, plus(foot, times(0.5, floorBoard)), middle],
        wood,
      ),
      sidingFront: boxSolid("leather", [floorWidth, railHeight, siding], [0, waist, floorDepth], hide),
      sidingLeft: boxSolid("leather", [siding, railHeight, floorDepth], [side, waist, middle], hide),
      sidingRight: boxSolid(
        "leather",
        [siding, railHeight, floorDepth],
        [times(-1, side), waist, middle],
        hide,
      ),
      rim: tubeSolid("ash", [rail, 0], floorWidth, [times(-1, side), rim, floorDepth], {
        ...wood,
        turn: facing("+x"),
      }),
    },
    sites: {
      inside: padContact([floorWidth, floorDepth], [0, top, middle], facing("+y")),
      edge: gripContact(floorWidth, rail, [0, rim, floorDepth], facing("+y")),
    },
    half: { floorWidth: 0.5, siding: 0.5 },
    front: { floorDepth: 1, siding: 0.5 },
    under: { wheelDiameter: 0.5 },
    bolster: floorWidth,
    corner: [side, top, floorDepth],
    constraints: [],
  };
}
