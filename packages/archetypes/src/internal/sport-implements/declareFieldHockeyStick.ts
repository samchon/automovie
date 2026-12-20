import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/** A round shaft on a round heel, with a flat head and its upturned toe. */
export function declareFieldHockeyStick(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStick.Dimension>,
  params: AutoMovieArchetypeFieldHockeyStick.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const length = { dimension: "length" } as const;
  const head = { dimension: "head" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const color: string = "#2b5797";
  const half = ({ operator: "*", left: width, right: 0.5 } as const);
  const rise = ({ operator: "*", left: head, right: 0.5 } as const);
  const handle = ({ operator: "+", left: length, right: { operator: "*", left: head, right: -1 } } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "fieldHockeyStick",
    name: "field hockey stick",
    draw,
    parts: [
      {
        id: "head",
        color,
        shape: {
          type: "box",
          width: params.toeLength,
          height: half,
          depth: width,
        },
      },
      {
        id: "toe",
        color,
        shape: {
          type: "box",
          width: half,
          height: rise,
          depth: width,
        },
      },
      {
        id: "heel",
        color,
        shape: {
          type: "strut",
          radius: half,
          // Up from the head's top on the shaft's line.
          from: { part: "head", align: { x: { share: 0.25 }, y: "max" } },
          to: { part: null, offset: { y: head } },
        },
      },
      {
        id: "shaft",
        color,
        shape: {
          type: "strut",
          radius: half,
          from: { part: "heel", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [
      {
        // A quarter of the head lies behind the shaft's line.
        parent: { part: null, offset: { x: -params.toeLength / 4 } },
        child: { part: "head", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "head", align: { x: "max", y: "min" } },
        child: { part: "toe", align: { x: "max", y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: width,
        length: handle,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: params.toeLength,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
