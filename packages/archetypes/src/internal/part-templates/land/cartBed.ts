import type { ICartTerms } from "../../wheeled-carriages/ICartTerms";
import { addCartTerms } from "../../wheeled-carriages/addCartTerms";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartStand } from "./ICartStand";

/** The bed's underside above the ground: the top of its floor stands `bedRise` over the hind axle. */
const UNDER: ICartTerms = { wheelDiameter: 0.5, bedRise: 1, floorBoard: -1 };

/**
 * An open body of boards on a bolster over the only or hind axle.
 *
 * @param axles With two axles its middle stands half-way between them, with one over that one.
 */
export function cartBed(axles: 1 | 2, paint: CartPaint): ICartStand {
  const { length, width, board, bedDepth } = CART_SIZE;
  const middle: PartMeasure = axles === 1 ? 0 : times(0.5, CART_SIZE.wheelbase);
  const foot: PartMeasure = measureCartTerms(UNDER);
  const top: PartMeasure = plus(foot, CART_SIZE.floorBoard);
  const brim: PartMeasure = plus(top, bedDepth);
  const side: PartMeasure = times(0.5, width);
  const out: PartMeasure = plus(side, board);
  const rear: PartMeasure = minus(middle, times(0.5, length));
  const front: PartMeasure = plus(middle, times(0.5, length));
  const wood = { ...BY_VOLUME, color: paint.wood };
  const coat = { ...BY_VOLUME, color: paint.coachPaint };
  /** A board across both ends of the side boards. */
  const across = (from: PartMeasure, to: PartMeasure) =>
    blockSolid("pine", [times(-1, out), top, from], [out, brim, to], coat);
  return {
    solids: {
      bedFloor: blockSolid("oak", [times(-1, side), foot, rear], [side, top, front], wood),
      bedLeft: blockSolid("pine", [side, top, rear], [out, brim, front], coat),
      bedRight: blockSolid(
        "pine",
        [times(-1, out), top, rear],
        [times(-1, side), brim, front],
        coat,
      ),
      bedFront: across(front, plus(front, board)),
      bedRear: across(minus(rear, board), rear),
      // It rests on the axle, whose middle its foot reaches.
      bolsterHind: boxSolid(
        "oak",
        [width, minus(CART_SIZE.bedRise, CART_SIZE.floorBoard), CART_SIZE.bolsterDepth],
        [0, times(0.5, plus(foot, times(0.5, CART_SIZE.wheelDiameter))), 0],
        wood,
      ),
    },
    sites: { inside: padContact([width, length], [0, top, middle], facing("+y")) },
    half: { width: 0.5, board: 1 },
    front: addCartTerms(
      [1, { length: 0.5, board: 1 }],
      [1, axles === 1 ? {} : { wheelbase: 0.5 }],
    ),
    under: UNDER,
    bolster: width,
    corner: [side, top, front],
    constraints: [
      {
        terms: { bedRise: 1, floorBoard: -1, axleDiameter: -0.5 },
        minimum: 0,
        reason: "The bed's floor lies over the hind axle.",
      },
    ],
  };
}
