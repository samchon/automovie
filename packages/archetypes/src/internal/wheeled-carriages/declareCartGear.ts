import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "../vehicle-structures/AXLE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";
import { declareCartWheels } from "./declareCartWheels";
import { drawCartPole } from "./drawCartPole";
import { placeCart } from "./placeCart";
import { reachCartPole } from "./reachCartPole";

/**
 * The rear wheels under the origin and, one wheelbase ahead, a steering front
 * axle. Two hounds reach ahead from it to a pin, on which the pole between them
 * pitches between the ground and the body.
 */
export function declareCartGear(gear: ICartGear): ICartForm[] {
  const [front, rear] = gear.radii;
  const surface = gear.surface === undefined ? {} : { surface: gear.surface };
  const pole = scaled(0.5, quantity<Dimension>("poleDiameter"));
  const hound = scaled(0.5, quantity<Dimension>("houndDiameter"));
  /** The place `length` along the pole's line, `x` beside it. */
  const along = (x: ICartGear.Measure, length: ICartGear.Measure) => ({
    ...reachCartPole(
      { part: "front-axle", axes: "model" as const, offset: { x } },
      gear.pole,
      gear.tip,
    ),
    reach: { z: length },
  });
  const hitch = quantity<Dimension>("poleHitch");
  const wood = { color: "wood", density: MATERIAL_DENSITIES.ash };
  return [
    declareCartWheels({
      track: gear.track,
      radius: rear,
      spokes: gear.spokes[1],
      z: 0,
      prefix: "rear-",
      spins: ["rearLeftSpin", "rearRightSpin"],
      ...surface,
    }),
    declareCartWheels({
      track: gear.track,
      radius: front,
      spokes: gear.spokes[0],
      z: gear.wheelbase,
      prefix: "front-",
      spins: ["frontLeftSpin", "frontRightSpin"],
      rides: "frontAxle",
      ...surface,
    }),
    {
      parts: declareBars<AutoMovieArchetypeCart.Dimension>([
        {
          // Its end lies one pole's length ahead of the axle, on the plane of
          // its end's height.
          id: "pole",
          radius: pole,
          from: along(0, hitch),
          to: along(0, gear.pole),
          ...wood,
        },
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `hound-${side}`,
          radius: hound,
          from: {
            part: "front-axle",
            axes: "model" as const,
            offset: { x: scaled(sign, sum(pole, hound)) },
          },
          to: along(scaled(sign, sum(pole, hound)), hitch),
          ...wood,
        })),
        {
          id: "pole-pin",
          radius: scaled(0.5, hound),
          from: along(scaled(-1, sum(pole, scaled(2, hound))), hitch),
          to: along(sum(pole, scaled(2, hound)), hitch),
          color: "metal",
          density: MATERIAL_DENSITIES.wroughtIron,
        },
      ]),
      drawings: drawCartPole(difference(gear.pole, hitch)),
      // Both hounds start in the axle, and one pin goes through their ends and the pole's.
      fits: [
        {
          parts: ["front-axle", "hound-left", "hound-right"],
          depth: {
            operator: "max",
            left: hound,
            right: scaled(0.5, quantity<Dimension>("axleDiameter")),
          },
        },
        { parts: ["pole", "pole-pin", "hound-left", "hound-right"], depth: scaled(0.5, hound) },
      ],
      joints: [
        {
          id: "frontAxle",
          kind: "hinge",
          at: {
            part: "front-axle",
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          carries: ["front-axle", "hound-left", "hound-right", "pole-pin"],
          travel: gear.lock,
          reverse: gear.reverseLock ?? gear.lock,
          rides: null,
        },
        {
          id: "drawbarPitch",
          kind: "hinge",
          at: { part: "pole", align: { y: "min" }, ...AXLE },
          carries: ["pole"],
          rides: "frontAxle",
          // Down until its end lies on the ground.
          travel: {
            point: { part: "pole", align: { y: "max" } },
            plane: { part: null },
          },
          // Up until the pole's top comes under the body where the body's front
          // corner is as far from the hinge. The pole then still passes that
          // corner, to whichever side the axle has turned.
          reverse: {
            point: {
              part: "pole",
              align: { y: "min" },
              offset: { y: quantity<Dimension>("noseReach") },
            },
            plane: placeCart(
              0,
              difference(sum(front, quantity<Dimension>("noseRise")), pole),
              0,
            ),
          },
        },
      ],
      sites: [
        {
          id: "coupling",
          at: { part: "pole", align: { y: "max" }, ...UPRIGHT },
        },
      ],
    },
  ];
}

type Dimension = AutoMovieArchetypeCart.Dimension;
