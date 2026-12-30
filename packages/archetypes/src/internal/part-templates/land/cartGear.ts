import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../../authored-measures/difference";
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
            [0, tip, sum<CartName>(S.wheelbase, S.poleRun)],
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
      poleRise: difference<CartName>(tip, FRONT),
      poleRun: { type: "offset", distance: "poleLength", perpendicular: "poleRise", sense: "positive" },
      poleSlope: { type: "inclination", rise: "poleRise", run: "poleRun" },
      pinRise: { type: "projection", length: "poleHitch", angle: "poleSlope", axis: "across" },
      pinRun: { type: "projection", length: "poleHitch", angle: "poleSlope", axis: "along" },
      hitchHeight: sum<CartName>(FRONT, S.pinRise),
      hitchAhead: sum<CartName>(S.wheelbase, S.pinRun),
      // Down until the tip reaches the ground.
      freePole: PITCHED,
      groundRun: { type: "offset", distance: "freePole", perpendicular: "hitchHeight", sense: "positive" },
      groundAngle: { type: "inclination", rise: "hitchHeight", run: "groundRun" },
      poleDrop: sum<CartName>(slope, S.groundAngle),
      // Up until the top of the pole passes under the front corner of the body.
      noseClearance: difference<CartName>(
        sum<CartName>(FRONT, S.noseRise),
        sum<CartName>(POLE, S.hitchHeight),
      ),
      noseRun: { type: "offset", distance: "noseReach", perpendicular: "noseClearance", sense: "positive" },
      noseAngle: { type: "inclination", rise: "noseClearance", run: "noseRun" },
      poleLift: difference<CartName>(S.noseAngle, slope),
      ...(gear.locked ? {} : besideBody(trackTerms)),
    },
  };
}

/** The turn at which the inner rear edge of a front wheel comes to the side of the body. */
function besideBody(track: Sum): NonNullable<ICartOutfit["laws"]> {
  return {
    frontRadius: FRONT,
    wheelInside: scaled<CartName>(0.5, difference<CartName>(track, S.wheelWidth)),
    wheelReach: { type: "distance", offsets: ["wheelInside", "frontRadius"] },
    wheelAngle: { type: "inclination", rise: "frontRadius", run: "wheelInside" },
    bodySide: sum<CartName>(S.noseAcross, S.turnGap),
    bodyRun: { type: "offset", distance: "wheelReach", perpendicular: "bodySide", sense: "positive" },
    bodyAngle: { type: "inclination", rise: "bodyRun", run: "bodySide" },
    axleLock: difference<CartName>(S.bodyAngle, S.wheelAngle),
  };
}
