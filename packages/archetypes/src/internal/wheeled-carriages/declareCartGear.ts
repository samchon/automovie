import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { AXLE } from "../vehicle-structures/AXLE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";
import { declareCartWheels } from "./declareCartWheels";
import { placeCart } from "./placeCart";

/**
 * The rear wheels under the origin and, one wheelbase ahead, a steering front
 * axle with a pole that pitches on it. The pitch's 180 degrees either way
 * cover the whole circle and are no measured limit.
 */
export function declareCartGear(gear: ICartGear): ICartForm[] {
  const [front, rear] = gear.radii;
  const surface = gear.surface === undefined ? {} : { surface: gear.surface };
  // The pole's length and its end's height give how far ahead it ends.
  const ahead: number = Math.sqrt(gear.pole ** 2 - (front - gear.tip) ** 2);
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
      parts: declareBars([
        {
          id: "pole",
          radius: 0.04,
          from: { part: "front-axle" },
          to: placeCart(0, gear.tip, gear.wheelbase + ahead),
          color: AutoMovieArchetypeCart.COLORS.wood,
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
