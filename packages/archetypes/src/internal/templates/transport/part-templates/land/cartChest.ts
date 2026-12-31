import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { seatContact } from "../mechanism/seatContact";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartStand } from "./ICartStand";

/**
 * A frame on the axle that carries a hollow chest over it, under a lid that opens at its rear edge
 * and is sat on while closed.
 *
 * @param hook Whether a hook behind the frame trails another load.
 */
export function cartChest(hook: boolean, paint: CartPaint): ICartStand {
  const { board, chestLength, chestWidth, chestDepth, frameWidth, frameRear } = CART_SIZE;
  const foot: PartMeasure = times(0.5, CART_SIZE.wheelDiameter);
  const deck: PartMeasure = plus(foot, CART_SIZE.frameHeight);
  const floor: PartMeasure = plus(deck, board);
  const brim: PartMeasure = plus(floor, chestDepth);
  const top: PartMeasure = plus(brim, board);
  const inside: PartMeasure = times(0.5, chestLength);
  const out: PartMeasure = plus(inside, board);
  // The chest stands over the axle.
  const room: PartMeasure = times(0.5, chestWidth);
  const edge: PartMeasure = plus(room, board);
  const front: PartMeasure = minus(CART_SIZE.length, frameRear);
  const coat = { ...BY_VOLUME, color: paint.paint };
  const wood = { ...BY_VOLUME, color: paint.wood };
  const block = (low: PartPoint, high: PartPoint) => blockSolid("pine", low, high, coat);
  const rod = times(0.5, CART_SIZE.pintleDiameter);
  return {
    solids: {
      frame: blockSolid(
        "oak",
        [times(-0.5, frameWidth), foot, times(-1, frameRear)],
        [times(0.5, frameWidth), deck, front],
        wood,
      ),
      chestFloor: block([times(-1, out), deck, times(-1, edge)], [out, floor, edge]),
      chestFront: block([times(-1, out), floor, room], [out, brim, edge]),
      chestBack: block([times(-1, out), floor, times(-1, edge)], [out, brim, times(-1, room)]),
      chestLeft: block([inside, floor, times(-1, room)], [out, brim, room]),
      chestRight: block([times(-1, out), floor, times(-1, room)], [times(-1, inside), brim, room]),
      ...(hook
        ? {
            pintle: barSolid(
              "wroughtIron",
              [rod, 0],
              [0, CART_SIZE.pintleHeight, times(-1, plus(frameRear, CART_SIZE.pintleLength))],
              [0, CART_SIZE.pintleHeight, times(-1, frameRear)],
              { color: paint.metal },
            ),
          }
        : {}),
    },
    sites: {
      load: padContact([chestLength, chestWidth], [0, floor, 0], facing("+y")),
      ...(hook
        ? {
            pintle: pointContact(
              [0, CART_SIZE.pintleHeight, times(-1, plus(frameRear, CART_SIZE.pintleHook))],
              facing("+y"),
            ),
          }
        : {}),
    },
    members: {
      chest: {
        joint: {
          type: "hinge",
          at: [0, top, times(-1, edge)],
          turn: facing("-x", "+y"),
          range: [0, 90],
          home: 0,
        },
        solids: { lid: block([times(-1, out), brim, times(-1, edge)], [out, top, edge]) },
        sites: { seat: seatContact([times(2, out), times(2, edge)], [0, top, edge]) },
      },
    },
    half: { chestLength: 0.5, board: 1 },
    front: { length: 1, frameRear: -1 },
    under: { wheelDiameter: 0.5 },
    bolster: frameWidth,
    corner: [times(0.5, frameWidth), deck, front],
    constraints: [
      {
        terms: { frameRear: 1, chestWidth: -0.5, board: -1 },
        minimum: 0,
        reason: "The chest stands on the frame.",
      },
      {
        terms: { length: 1, frameRear: -1, chestWidth: -0.5, board: -1 },
        minimum: 0,
        reason: "The chest stands on the frame ahead of the axle too.",
      },
    ],
  };
}
