import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDrinkwareStation } from "./IDrinkwareStation";

/**
 * Draw the meridian between the floor and the rim or neck. The catalogue uses
 * four angular intervals below the widest section and three above it. These
 * knots also define the physical hollow and the vessel's liquid capacity.
 */
export function outlineDrinkware(
  { outline, opens = 30, closes = 60 }: AutoMovieArchetypeDrinkware.IForm,
  belly: number,
  body: Length,
  floor: Length,
  radius: Length,
  end: Length,
): readonly IDrinkwareStation[] {
  const bottom = { y: 0, outer: floor };
  const top = { y: body, outer: end };
  if (outline === "straight") return [bottom, top];
  const foot: IDrinkwareStation = outline === "shoulder"
    ? bottom
    : {
        ...bottom,
        ellipse: { widest: "finish", degrees: difference<never>(90, opens), intervals: 4 },
      };
  if (outline === "opening") return [foot, top];
  return [
    foot,
    {
      y: scaled(belly, body),
      outer: radius,
      ellipse: { widest: "start", degrees: closes, intervals: 3 },
    },
    top,
  ];
}

type Length = IDrinkwareStation["outer"];
