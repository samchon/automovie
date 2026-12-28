import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../../authored-measures/difference";
import { quotient } from "../../authored-measures/quotient";
import { scaled } from "../../authored-measures/scaled";
import { sum } from "../../authored-measures/sum";
import type { ICartTerms } from "../../wheeled-carriages/ICartTerms";
import { deriveCartNose } from "../../wheeled-carriages/deriveCartNose";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { facing } from "../mechanism/facing";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartStand } from "./ICartStand";
import type { ICartWheelStock } from "./ICartWheelStock";
import { cartWheels } from "./cartWheels";

type Expression = IAutoMovieModelDeclaration.IExpression<CartName>;
type Sum = IAutoMovieModelDeclaration.IArithmetic<CartName>;

const S = CART_SIZE;
const FRONT: Sum = scaled<CartName>(0.5, S.frontWheelDiameter);
const POLE: Sum = scaled<CartName>(0.5, S.poleDiameter);

/** The pole ahead of its pin. */
const PITCHED: Sum = difference<CartName>(S.poleLength, S.poleHitch);

/**
 * The hind wheels under the origin and, one wheelbase ahead, a front axle that steers. Two hounds
 * reach ahead from it to a pin, on which the pole between them pitches from the ground up to the
 * body.
 *
 * @param gear The distance between the wheels, how many spokes a front and a hind wheel have, what
 *   the wheels are made of, the lower front edge of the body that the pole and the front wheels
 *   have to pass, whether the pole rises to `tongueHeight` or lies level, and whether the author
 *   states how far the axle turns. Absent, it turns until a wheel comes beside the body.
 */
export function cartGear(
  gear: Readonly<{
    track: ICartTerms;
    spokes: readonly [front: number, hind: number];
    stock: ICartWheelStock;
    edge: Pick<ICartStand, "half" | "front" | "under">;
    level: boolean;
    locked: boolean;
  }>,
  paint: CartPaint,
): ICartOutfit {
  const { stock, spokes } = gear;
  const trackTerms = measureCartTerms(gear.track);
  const hind = cartWheels(
    {
      track: trackTerms,
      radius: times(0.5, S.wheelDiameter),
      z: 0,
      spokes: spokes[1],
      spins: ["rearLeftSpin", "rearRightSpin"],
      stock,
    },
    paint,
  );
  const front = cartWheels(
    {
      track: trackTerms,
      radius: FRONT,
      z: S.wheelbase,
      spokes: spokes[0],
      spins: ["frontLeftSpin", "frontRightSpin"],
      stock,
      on: "frontAxle",
    },
    paint,
  );
  const wood = { ...BY_VOLUME, color: paint.wood };
  const slope: Expression = gear.level ? 0 : S.poleSlope;
  const tip: Expression = gear.level ? FRONT : S.tongueHeight;
  const lock: PartMeasure = gear.locked ? S.frontLock : S.axleLock;
  const forward = turning("x", times(-1, slope), facing("+z"));
  const hound: PartMeasure = times(0.5, S.houndDiameter);
  const beside: PartMeasure = plus(POLE, hound);
  const pin: PartMeasure = plus(POLE, S.houndDiameter);
  const pivot: PartPoint = [0, S.hitchHeight, S.hitchAhead];
  const side = (sign: 1 | -1): IPartSolid =>
    tubeSolid("ash", [hound, 0], S.poleHitch, [times(sign, beside), FRONT, S.wheelbase], {
      ...wood,
      turn: forward,
    });
  return {
    solids: { axle: hind.axle },
    members: {
      ...hind.members,
      frontAxle: {
        joint: {
          type: "hinge",
          at: [0, FRONT, S.wheelbase],
          turn: facing("+y", "+z"),
          range: [times(-1, lock), lock],
          home: 0,
        },
        solids: {
          bar: front.axle,
          houndLeft: side(1),
          houndRight: side(-1),
          pin: tubeSolid(
            "wroughtIron",
            [times(0.5, hound), 0],
            times(2, pin),
            [times(-1, pin), S.hitchHeight, S.hitchAhead],
            { color: paint.metal, turn: facing("+x") },
          ),
        },
      },
      ...front.members,
      drawbarPitch: {
        on: "frontAxle",
        joint: {
          type: "hinge",
          at: pivot,
          turn: facing("+x", "+z"),
          range: [times(-1, S.poleLift), S.poleDrop],
          home: 0,
        },
        solids: {
          pole: tubeSolid("ash", [POLE, 0], PITCHED, pivot, { ...wood, turn: forward }),
        },
        sites: {
          coupling: pointContact(
            [0, tip, sum<CartName>(S.wheelbase, along(S.poleLength, "cos", slope))],
            facing("+y"),
          ),
        },
      },
    },
    opposed: ["frontAxle"],
    pairs: [
      ["rearLeftSpin", "rearRightSpin"],
      ["frontLeftSpin", "frontRightSpin"],
    ],
    laws: {
      ...deriveCartNose(gear.edge),
      ...(gear.level
        ? {}
        : { poleSlope: turnOf("asin", difference<CartName>(tip, FRONT), S.poleLength) }),
      hitchHeight: sum<CartName>(FRONT, along(S.poleHitch, "sin", slope)),
      hitchAhead: sum<CartName>(S.wheelbase, along(S.poleHitch, "cos", slope)),
      // Down until its end lies on the ground.
      poleDrop: sum<CartName>(slope, turnOf("asin", S.hitchHeight, PITCHED)),
      // Up until its top comes under the body where the body's front corner is as far from the pin,
      // so that it still passes that corner to whichever side the axle has turned.
      poleLift: difference<CartName>(
        turnOf(
          "asin",
          difference<CartName>(
            sum<CartName>(FRONT, S.noseRise),
            sum<CartName>(POLE, S.hitchHeight),
          ),
          S.noseReach,
        ),
        slope,
      ),
      ...(gear.locked ? {} : { axleLock: besideBody(trackTerms) }),
    },
  };
}

/** How far a length along the resting pole reaches up or ahead. */
function along(length: Expression, way: "sin" | "cos", slope: Expression): Sum {
  return { operator: "*", left: length, right: { function: way, of: slope } };
}

function turnOf(
  inverse: "asin" | "acos" | "atan",
  side: Expression,
  other: Expression,
): IAutoMovieModelDeclaration.IFunction<CartName> {
  return { function: inverse, of: quotient<CartName>(side, other) };
}

/** The turn at which the inner rear edge of a front wheel comes to the side of the body. */
function besideBody(track: Sum): Sum {
  const inner = difference<CartName>(
    scaled<CartName>(0.5, track),
    scaled<CartName>(0.5, S.wheelWidth),
  );
  const square = (value: Sum): Sum => ({ operator: "*", left: value, right: value });
  return difference<CartName>(
    turnOf("acos", sum<CartName>(S.noseAcross, S.turnGap), {
      function: "sqrt",
      of: sum<CartName>(square(inner), square(FRONT)),
    }),
    turnOf("atan", FRONT, inner),
  );
}
