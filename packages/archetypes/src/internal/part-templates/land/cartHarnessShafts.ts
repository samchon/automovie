import { difference } from "../../authored-measures/difference";
import { sum } from "../../authored-measures/sum";
import { CART_HARNESS_CONSTRAINTS } from "../../wheeled-carriages/CART_HARNESS_CONSTRAINTS";
import { CART_READINGS } from "../../wheeled-carriages/CART_READINGS";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sidePairs } from "../mechanism/sidePairs";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import { cartShafts } from "./cartShafts";

/** Estimated breadth of a hand that closes round a line, metres. */
const HAND = 0.1;

/**
 * Two shafts level at an animal's tugs, whose tips are beside its withers, and a single tree as
 * wide as its barrel, level with its points of draft, for the traces. The driver holds the lines
 * at the stated grips.
 *
 * @param corner The upper front corner of the floor on the left, from which a shaft is strutted.
 * @param given Whether the length of the shafts is given, so that the room behind the animal
 *   follows from it, or that room, from which the length follows.
 */
export function cartHarnessShafts(
  corner: PartPoint,
  given: "shaftLength" | "clearance",
  paint: CartPaint,
): ICartOutfit {
  const { tugX, tugHeight, draftHeight, singleTreeAhead: tree, withersAhead } = CART_SIZE;
  const radius: PartMeasure = times(0.5, CART_SIZE.shaftDiameter);
  // Each shaft lies beside the barrel.
  const half: PartMeasure = plus(tugX, radius);
  const tip: PartMeasure = plus(tree, CART_SIZE.shaftLength);
  const wood = { ...BY_VOLUME, color: paint.wood };
  const animal = difference<CartName>(withersAhead, CART_SIZE.buttockAhead);
  const couplingZ: PartMeasure = plus(minus(tip, withersAhead), CART_SIZE.tugAhead);
  const reinHalf: PartMeasure = times(0.5, {
    function: "atan",
    of: {
      operator: "/",
      left: minus(CART_SIZE.terretHeight, CART_SIZE.lineGripHeight),
      right: minus(couplingZ, CART_SIZE.lineGripAhead),
    },
  });
  const reinSin: PartMeasure = times(-Math.SQRT1_2, { function: "sin", of: reinHalf });
  const reinCos: PartMeasure = times(Math.SQRT1_2, { function: "cos", of: reinHalf });
  const reinTurn = [reinSin, times(-1, reinCos), times(-1, reinSin), reinCos] as const;
  const line = (sign: 1 | -1) =>
    gripContact(
      HAND,
      0.5 * CART_READINGS.line,
      [times(sign, CART_SIZE.terretX), CART_SIZE.lineGripHeight, CART_SIZE.lineGripAhead],
      reinTurn,
    );
  return {
    solids: {
      ...cartShafts(half, tugHeight, tree, tip, corner, paint),
      bar: tubeSolid("ash", [radius, 0], times(2, half), [times(-1, half), tugHeight, tree], {
        ...wood,
        turn: facing("+x"),
      }),
      stay: barSolid(
        "wroughtIron",
        [times(0.5, CART_SIZE.stayDiameter), 0],
        [0, draftHeight, tree],
        [0, tugHeight, tree],
        { color: paint.metal },
      ),
      singleTree: tubeSolid("ash", [radius, 0], times(2, tugX), [times(-1, tugX), draftHeight, tree], {
        ...wood,
        turn: facing("+x"),
      }),
    },
    sites: {
      // As far behind the tips as the tugs are behind the withers.
      coupling: pointContact([0, tugHeight, couplingZ], facing("+y")),
      leftTrace: pointContact([tugX, draftHeight, tree], facing("+y")),
      rightTrace: pointContact([times(-1, tugX), draftHeight, tree], facing("+y")),
      leftLineGrip: line(1),
      rightLineGrip: line(-1),
    },
    pairs: sidePairs("Trace", "LineGrip"),
    laws:
      given === "shaftLength"
        ? { clearance: difference<CartName>(CART_SIZE.shaftLength, animal) }
        : { shaftLength: sum<CartName>(animal, CART_SIZE.clearance) },
    constraints: CART_HARNESS_CONSTRAINTS,
  };
}
