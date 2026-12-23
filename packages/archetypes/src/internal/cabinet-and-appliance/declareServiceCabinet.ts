import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";

type Dimension = AutoMovieArchetypeMachine.Dimension;

/** The standing cabinet a service machine is built on. */
interface IServiceCabinet {
  parts: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
}

/** The openings in a cabinet's front and how deep they go. */
interface IServiceFront {
  /** The depth of the front the openings pass through, metres. */
  depth: number;

  /** One ring for each opening, in the model's X and Y. */
  holes: readonly (readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelOutlinePoint,
    Dimension
  >[])[];
}

/**
 * A cabinet on the floor centred at the origin. With a front, `cabinet-front`
 * stands before the `cabinet` and its openings end at that.
 *
 * @param color The cabinet's colour.
 * @param density Its density against the machine's other parts.
 * @param front The front's openings; a plain cabinet when absent.
 */
export function declareServiceCabinet(
  color: string,
  density: number,
  front?: IServiceFront,
): IServiceCabinet {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  if (front === undefined)
    return {
      parts: [
        {
          id: "cabinet",
          shape: { type: "box", width, height, depth },
          color,
          density,
        },
      ],
      connections: [placeAt("cabinet", {}, { y: "min" })],
    };
  return {
    parts: [
      {
        id: "cabinet",
        shape: {
          type: "box",
          width,
          height,
          depth: difference(depth, front.depth),
        },
        color,
        density,
      },
      {
        id: "cabinet-front",
        shape: {
          type: "extrusion",
          outer: rectangleOutline<Dimension>(width, height, {
            x: 0,
            y: scaled(0.5, height),
          }),
          holes: front.holes,
          depth: front.depth,
        },
        color,
        density,
      },
    ],
    connections: [
      placeAt("cabinet", { z: scaled(-0.5, depth) }, { y: "min", z: "min" }),
      placeAt("cabinet-front", { z: scaled(0.5, depth) }, { z: "max" }),
    ],
  };
}

/**
 * The surfaces a person leans on or pushes: the cabinet's front and its `+X`
 * side, each at the middle of its face.
 */
export function declareServiceSides(): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<"front" | "side">,
  Dimension
>[] {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  return [
    {
      id: "front",
      kind: "surface",
      at: {
        part: null,
        offset: { y: scaled(0.5, height), z: scaled(0.5, depth) },
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
      width,
      depth: height,
    },
    {
      id: "side",
      kind: "surface",
      at: {
        part: null,
        offset: { x: scaled(0.5, width), y: scaled(0.5, height) },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      width: depth,
      depth: height,
    },
  ];
}
