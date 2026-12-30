import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { CART_READINGS } from "./CART_READINGS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCartShafts } from "./declareCartShafts";
import { joinCartShafts } from "./joinCartShafts";
import { placeCart } from "./placeCart";

/**
 * Two shafts level at an animal's tugs, whose tips are beside its withers, and a single
 * tree as wide as its barrel, level with its points of draft, for the traces. The driver
 * holds the lines at the measured grips.
 *
 * @param floor The body's part from whose front corners the shafts are strutted.
 */
export function declareCartHarnessShafts(floor: string): ICartForm {
  const tree = quantity<Dimension>("singleTreeAhead");
  const barrel = quantity<Dimension>("tugX");
  const draft = quantity<Dimension>("draftHeight");
  const tug = quantity<Dimension>("tugHeight");
  const radius = scaled(0.5, quantity<Dimension>("shaftDiameter"));
  const tip = sum(tree, quantity<Dimension>("shaftLength"));
  // As far behind the tips as the tugs are behind the withers.
  const coupling = sum(
    difference(tip, quantity<Dimension>("withersAhead")),
    quantity<Dimension>("tugAhead"),
  );
  const wood = { color: "wood", density: MATERIAL_DENSITIES.ash };
  return {
    parts: [
      ...declareCartShafts({
        // Each beside the barrel.
        half: sum(barrel, radius),
        height: tug,
        from: tree,
        to: tip,
        floor,
      }),
      ...declareBars<Dimension>([
        {
          id: "bar",
          radius,
          // Across between the two shafts' rear ends.
          from: { part: "shaft-right", align: { y: "min" } },
          to: { part: "shaft-left", align: { y: "min" } },
          ...wood,
        },
        {
          id: "stay",
          radius: scaled(0.5, quantity<Dimension>("stayDiameter")),
          // From the middle of the bar up to the single tree's middle.
          from: { part: "bar" },
          to: { part: "single-tree" },
          color: "metal",
          density: MATERIAL_DENSITIES.wroughtIron,
        },
        {
          id: "single-tree",
          radius,
          from: placeCart(scaled(-1, barrel), draft, tree),
          to: placeCart(barrel, draft, tree),
          ...wood,
        },
      ]),
    ],
    fits: [
      ...joinCartShafts(floor),
      // The bar joins the shafts' ends, and its stay the middle of the single tree.
      { parts: ["shaft-left", "shaft-right", "bar", "stay", "single-tree"], depth: radius },
    ],
    pairs: [["leftTrace", "rightTrace"], ["leftLineGrip", "rightLineGrip"]],
    sites: [
      { id: "coupling", at: placeCart(0, tug, coupling) },
      {
        id: "leftTrace",
        at: { part: "single-tree", align: { y: "max" }, ...UPRIGHT },
      },
      {
        id: "rightTrace",
        at: { part: "single-tree", align: { y: "min" }, ...UPRIGHT },
      },
      ...CART_SIDES.map(({ side, sign }) => {
        const x = scaled(sign, quantity<Dimension>("terretX"));
        return {
          id: `${side}LineGrip`,
          symmetry: "round",
          at: {
            ...placeCart(
              x,
              quantity<Dimension>("lineGripHeight"),
              quantity<Dimension>("lineGripAhead"),
            ),
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { to: placeCart(x, quantity<Dimension>("terretHeight"), coupling) },
            },
          },
          aperture: CART_READINGS.line,
        } as const;
      }),
    ],
  };
}

type Dimension = AutoMovieArchetypeCart.Dimension;
