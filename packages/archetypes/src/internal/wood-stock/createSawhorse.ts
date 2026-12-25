import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { WOOD_STOCK_COLORS } from "./WOOD_STOCK_COLORS";
import { WOOD_STOCK_UNITS } from "./WOOD_STOCK_UNITS";
import { woodStockOptions } from "./woodStockOptions";

type Dimension = AutoMovieArchetypeWoodStock.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The estimated law of each lesser size whose author states none. */
const LAWS = {
  legSpan: scaled(0.8, quantity<Dimension>("length")),
  rungRise: scaled(0.3, quantity<Dimension>("height")),
  rungDiameter: scaled(0.7, quantity<Dimension>("legDiameter")),
} as const;

const ENDS = ["left", "right"] as const;
const FACES = ["front", "back"] as const;

/** A beam along X on two pairs of legs that lean apart, each pair with a rung. */
export function createSawhorse(
  params: AutoMovieArchetypeWoodStock.ISawhorseParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodStock.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, color = WOOD_STOCK_COLORS.sawhorse, ...fixed } = params;
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const legRadius = scaled(0.5, quantity<Dimension>("legDiameter"));
  const legs = ENDS.flatMap((end) =>
    FACES.map((face): Node<IAutoMovieModelElement> => {
      const x = scaled(
        end === "left" ? 0.5 : -0.5,
        quantity<Dimension>("legSpan"),
      );
      return {
        id: `leg-${end}-${face}`,
        shape: {
          type: "strut",
          radius: legRadius,
          from: { part: "beam", offset: { x } },
          to: {
            part: null,
            offset: {
              x,
              z: scaled(
                face === "front" ? 0.5 : -0.5,
                quantity<Dimension>("spread"),
              ),
            },
          },
          rim: "to",
        },
        color,
      };
    }),
  );
  const rungEnd = (leg: string) => ({
    part: leg,
    align: { y: "max" },
    offset: { y: scaled(-1, quantity<Dimension>("rungRise")) },
  }) as const;
  return {
    type: "model",
    location,
    id: id ?? "sawhorse",
    name: "sawhorse",
    draw: {
      family: "woodStock",
      units: WOOD_STOCK_UNITS,
      seed,
      fixed,
      laws: LAWS,
      choices: { kind: { value: "sawhorse", options: woodStockOptions } },
      constraints: [
        {
          terms: { spread: 1, width: -1 },
          minimum: 0,
          reason: "The legs lean out from under the beam.",
        },
      ],
    },
    parts: [
      {
        id: "beam",
        shape: {
          type: "box",
          width: length,
          height: quantity<Dimension>("beamDepth"),
          depth: width,
        },
        color,
      },
      ...legs,
      ...ENDS.map(
        (end): Node<IAutoMovieModelElement> => ({
          id: `rung-${end}`,
          shape: {
            type: "strut",
            radius: scaled(0.5, quantity<Dimension>("rungDiameter")),
            from: rungEnd(`leg-${end}-back`),
            to: rungEnd(`leg-${end}-front`),
          },
          color,
        }),
      ),
    ],
    // The legs start in the beam's middle, and the rungs end in the legs' axes.
    fits: [
      { parts: ["beam", ...legs.map(({ id: leg }) => leg)], depth: scaled(0.5, quantity<Dimension>("beamDepth")) },
      { parts: [...legs.map(({ id: leg }) => leg), ...ENDS.map((end) => `rung-${end}`)], depth: legRadius },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: quantity<Dimension>("height") } },
        child: { part: "beam", align: { y: "max" } },
      },
    ],
    relations: [
      {
        type: "inside",
        things: ENDS.flatMap((end) =>
          FACES.map((face) => ({
            part: `leg-${end}-${face}`,
            end: "y-min" as const,
          })),
        ),
        of: "beam",
      },
      { type: "above", things: ENDS.map((end) => `rung-${end}`) },
      {
        type: "apart",
        things: ENDS.map((end) => `rung-${end}`),
        from: ["beam"],
      },
    ],
    sites: touching([
      {
        id: "top",
        outline: "face",
        at: { part: "beam", align: { y: "max" } },
      },
      {
        id: "beamGrip",
        symmetry: "none",
        at: { part: "beam", align: { y: "max" } },
        aperture: width,
        length,
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
