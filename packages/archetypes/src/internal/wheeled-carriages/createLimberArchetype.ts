import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeLimber } from "../../vehicles/land/AutoMovieArchetypeLimber";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  const radius: number = sumArchetypeTerms([0.5, d.wheelDiameter]);
  // The chest's outside, its boards included, sits on the frame.
  const width: number = chest.length + 2 * board;
  const depth: number = chest.width + 2 * board;
  const paint = { color: AutoMovieArchetypeCart.COLORS.paint };
  const { parts, connections } = declareBoxes([
    {
      id: "frame",
      size: [0.5, 0.08, d.length],
      // A rear's length behind the axle's middle.
      on: { part: "axle", axes: "model", offset: { z: -rear } },
      by: { x: "center", y: "min", z: "min" },
      color: AutoMovieArchetypeCart.COLORS.wood,
    },
    {
      id: "chest",
      size: [width, chest.depth + board, depth],
      // Over the axle: the frame's top at its rear end, a rear's length on.
      on: {
        part: "frame",
        align: { y: "max", z: "min" },
        offset: { z: rear },
      },
      by: { y: "min" },
      ...paint,
    },
    {
      id: "chest-lid",
      size: [width, board, depth],
      on: { part: "chest", align: { y: "max" } },
      by: { y: "min" },
      ...paint,
      density: 0.5,
    },
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars([
          {
            id: "pole",
            radius: 0.04,
            // Ahead from the middle of the frame's front end.
            from: { part: "frame", align: { z: "max" } },
            to: {
              part: "frame",
              align: { z: "max" },
              offset: { z: d.poleLength },
            },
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
          at: { part: "chest-lid", align: { y: "max", z: "max" }, axes: "model" },
          depth,
          width,
        },
        {
          id: "coupling",
          kind: "hook",
          at: { part: "pole", align: { y: "max" }, axes: "model" },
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
