import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeLimber } from "../../vehicles/land/AutoMovieArchetypeLimber";
import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Two-wheeled towing limber. */
export function createLimberArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLimber.Affordance,
  AutoMovieArchetypeLimber.Dimension
> {
  const dimensions = drawCart("limber", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareLimber(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ),
  );
}

/**
 * A frame on one axle carrying the ammunition chest, with a pole ahead and the
 * pintle hook behind.
 */
function declareLimber(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const { rear, chest, board, pintle } = AutoMovieArchetypeCart.LIMBER;
  const radius: number = d.wheelDiameter / 2;
  const front: number = d.length - rear;
  const pole: number = radius + 0.04;
  // The chest's outside, its boards included, on the frame.
  const base: number = radius + 0.08;
  const lid: number = base + chest.depth + 2 * board;
  const width: number = chest.length + 2 * board;
  const depth: number = chest.width + 2 * board;
  const paint = { color: AutoMovieArchetypeCart.COLORS.paint };
  const across = [-width / 2, width / 2] as const;
  const along = [-depth / 2, depth / 2] as const;
  const { parts, connections } = declareBoxes([
    boxBetween("frame", [-0.25, 0.25], [radius, base], [-rear, front], {
      color: AutoMovieArchetypeCart.COLORS.wood,
    }),
    boxBetween("chest", across, [base, lid - board], along, paint),
    boxBetween("chest-lid", across, [lid - board, lid], along, {
      ...paint,
      density: 0.5,
    }),
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars([
          {
            id: "pole",
            radius: 0.04,
            from: placeCart(0, pole, front),
            to: placeCart(0, pole, front + d.poleLength),
            color: AutoMovieArchetypeCart.COLORS.wood,
          },
          {
            id: "pintle",
            radius: 0.02,
            from: placeCart(0, pintle, -rear),
            to: placeCart(0, pintle, -rear - 0.1),
            color: AutoMovieArchetypeCart.COLORS.metal,
          },
        ]),
      ],
      connections,
      joints: [
        {
          id: "chest",
          kind: "hinge",
          at: {
            part: "chest-lid",
            align: { y: "max", z: "min" },
            facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          carries: ["chest-lid"],
          travel: 90,
          rides: null,
        },
      ],
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: placeCart(0, lid, depth / 2),
          depth,
          width,
        },
        {
          id: "coupling",
          kind: "hook",
          at: placeCart(0, pole, front + d.poleLength),
        },
        {
          id: "pintle",
          kind: "hook",
          at: placeCart(0, pintle, -rear - 0.08),
        },
      ],
    },
    declareCartWheels({
      track: d.track,
      radius,
      spokes: 12,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
    }),
  ];
}
