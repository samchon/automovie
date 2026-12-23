import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_COLORS } from "./CART_COLORS";
import { AXLE } from "../vehicle-structures/AXLE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";
import { declareCartWheels } from "./declareCartWheels";
import { reachCartPole } from "./reachCartPole";

/**
 * The rear wheels under the origin and, one wheelbase ahead, a steering front
 * axle with a pole that pitches on it. The pitch's 180 degrees either way
 * cover the whole circle and are no measured limit.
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
          radius: 0.04,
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
          travel: 180,
          reverse: 180,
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
