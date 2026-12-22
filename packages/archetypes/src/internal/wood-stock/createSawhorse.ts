import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { scaled } from "../authored-measures/scaled";
import { WOOD_STOCK_OPTIONS } from "./WOOD_STOCK_OPTIONS";
import { WOOD_STOCK_UNITS } from "./WOOD_STOCK_UNITS";

type Dimension = AutoMovieArchetypeWoodStock.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Place of each pair of legs from the beam's middle, as a share of its length. */
const STATION: number = 0.4;

/** Height of the rung between two legs, as a share of a leg from its foot. */
const RUNG: number = 0.3;

/** The rung's diameter as a share of a leg's. */
const SLIM: number = 0.7;

/** Authored run of the beam that a carrying hand takes, metres. */
const HAND: number = 0.1;

const WOOD: string = "#b98d58";

/** A beam along X on two pairs of legs that lean apart, each pair with a rung. */
export function createSawhorse(
  params: AutoMovieArchetypeWoodStock.ISawhorseParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodStock.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const spread = { dimension: "spread" } as const;
  const legRadius = scaled<Dimension>(0.5, { dimension: "legDiameter" });
  const legs = (["left", "right"] as const).flatMap((end) =>
    (["front", "back"] as const).map((face): Node<IAutoMovieModelElement> => {
      const x = scaled<Dimension>(end === "left" ? STATION : -STATION, length);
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
              z: scaled<Dimension>(face === "front" ? 0.5 : -0.5, spread),
            },
          },
          rim: "to",
        },
        color: WOOD,
      };
    }),
  );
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
      choices: { kind: { value: "sawhorse", options: WOOD_STOCK_OPTIONS } },
      constraints: [
        {
          terms: { spread: 1, width: -1 },
          minimum: 0,
          reason: "The legs lean out from under the beam.",
        },
        {
          terms: { height: 1, beamDepth: -1 },
          minimum: 0,
          reason: "The beam stands above the floor.",
        },
      ],
    },
    parts: [
      {
        id: "beam",
        shape: {
          type: "box",
          width: length,
          height: { dimension: "beamDepth" },
          depth: width,
        },
        color: WOOD,
      },
      ...legs,
      ...(["left", "right"] as const).map(
        (end): Node<IAutoMovieModelElement> => ({
          id: `rung-${end}`,
          shape: {
            type: "strut",
            radius: scaled(SLIM, legRadius),
            from: {
              part: `leg-${end}-back`,
              align: { y: { share: 1 - RUNG } },
            },
            to: {
              part: `leg-${end}-front`,
              align: { y: { share: 1 - RUNG } },
            },
          },
          color: WOOD,
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: { dimension: "height" } } },
        child: { part: "beam", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "stack-top",
        at: { part: "beam", align: { y: "max" } },
      },
      {
        id: "beamGrip",
        kind: "handle",
        symmetry: "none",
        at: { part: "beam", align: { y: "max" } },
        grip: "power",
        aperture: width,
        length: HAND,
      },
    ],
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
