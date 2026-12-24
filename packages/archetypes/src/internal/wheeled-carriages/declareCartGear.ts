import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { CART_COLORS } from "./CART_COLORS";
import { AXLE } from "../vehicle-structures/AXLE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";
import { declareCartWheels } from "./declareCartWheels";
import { placeCart } from "./placeCart";
import { reachCartPole } from "./reachCartPole";

type Dimension = AutoMovieArchetypeCart.Dimension;

/** Authored radius of a pole, metres. */
const POLE: number = 0.04;

/** Authored room ahead of the body in which a raised pole meets it, metres. */
const AHEAD: number = 0.15;

/**
 * The rear wheels under the origin and, one wheelbase ahead, a steering front
 * axle with a pole that pitches on it between the ground and the body.
 */
export function declareCartGear(gear: ICartGear): ICartForm[] {
  const [front, rear] = gear.radii;
  const surface = gear.surface === undefined ? {} : { surface: gear.surface };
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
          id: "pole",
          radius: POLE,
          density: MATERIAL_DENSITIES.ash,
          from: { part: "front-axle" },
          // Its end lies one pole's length ahead of the axle, on the plane of
          // its end's height.
          to: reachCartPole(
            { part: "front-axle", axes: "model" },
            gear.pole,
            gear.tip,
          ),
          color: CART_COLORS.wood,
        },
      ]),
      joints: [
        {
          id: "frontAxle",
          kind: "wheel",
          at: {
            part: "front-axle",
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          carries: ["front-axle"],
          travel: gear.lock,
          rides: null,
        },
        {
          id: "drawbarPitch",
          kind: "hinge",
          at: { part: "front-axle", ...AXLE },
          carries: ["pole"],
          // Down until its end lies on the ground.
          travel: {
            point: { part: "pole", align: { y: "max" } },
            plane: { part: null },
          },
          // Up until the pole comes under the body's front edge. The pole draws
          // back from that edge as it rises, so the point lies ahead of it.
          reverse: {
            point: {
              part: "pole",
              align: { y: "min" },
              offset: { y: sum<Dimension>(gear.body.ahead, AHEAD) },
            },
            plane: placeCart(0, difference<Dimension>(gear.body.height, POLE), 0),
          },
        },
      ],
      sites: [
        {
          id: "coupling",
          kind: "hook",
          at: { part: "pole", align: { y: "max" }, ...UPRIGHT },
        },
      ],
    },
  ];
}
