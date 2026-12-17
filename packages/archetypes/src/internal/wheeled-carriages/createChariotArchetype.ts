import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeChariot } from "../../vehicles/land/AutoMovieArchetypeChariot";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Two-wheeled standing chariot. */
export function createChariotArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeChariot.Dimension
> {
  const dimensions = drawCart("chariot", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareChariot(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ),
  );
}

/**
 * A floor on the axle with a siding round its front, and a pole rising from
 * the axle to the yoke on the horses' withers.
 */
function declareChariot(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const radius: number = d.wheelDiameter / 2;
  const half: number = d.floorWidth / 2;
  const floor: number = radius + 0.03;
  const rail: number = floor + d.railHeight;
  // The pole's length and the withers' height give how far ahead it ends.
  const ahead: number = Math.sqrt(
    d.poleLength ** 2 - (d.withersHeight - radius) ** 2,
  );
  const siding = { color: AutoMovieArchetypeCart.COLORS.paint, density: 0.3 };
  const wood = { color: AutoMovieArchetypeCart.COLORS.wood };
  const { parts, connections } = declareBoxes([
    boxBetween("floor", [-half, half], [radius, floor], [0, d.floorDepth], {
      ...wood,
      density: 0.4,
    }),
    boxBetween(
      "siding-front",
      [-half, half],
      [floor, rail],
      [d.floorDepth - 0.01, d.floorDepth + 0.01],
      siding,
    ),
    ...CART_SIDES.map(({ side, sign }) =>
      boxBetween(
        `siding-${side}`,
        [sign * half - 0.01, sign * half + 0.01],
        [floor, rail],
        [0, d.floorDepth],
        siding,
      ),
    ),
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars([
          {
            id: "rim",
            radius: 0.015,
            from: placeCart(-half, rail, d.floorDepth),
            to: placeCart(half, rail, d.floorDepth),
            ...wood,
          },
          {
            id: "pole",
            radius: 0.028,
            from: placeCart(0, radius, 0),
            to: placeCart(0, d.withersHeight, ahead),
            ...wood,
          },
        ]),
      ],
      connections,
      sites: [
        {
          id: "floor",
          kind: "surface",
          at: { part: "floor", align: { y: "max" } },
          width: d.floorWidth,
          depth: d.floorDepth,
        },
        {
          id: "rim",
          kind: "bar",
          symmetry: "round",
          at: { part: "rim", ...UPRIGHT },
          grip: "power",
          aperture: 0.03,
          length: d.floorWidth,
        },
        {
          id: "coupling",
          kind: "hook",
          at: { part: "pole", align: { y: "max" }, ...UPRIGHT },
        },
      ],
    },
    declareCartWheels({
      track: d.track,
      radius,
      spokes: 6,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
    }),
  ];
}
