import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";

/**
 * A cigar-shaped head lying across the foot of a cane, with a wrapped grip and
 * a wrist sling at the top.
 */
export function declarePoloMallet(
  draw: IAutoMovieModelDraw<AutoMovieArchetypePoloMallet.Dimension>,
  params: AutoMovieArchetypePoloMallet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoloMallet.Affordance,
  AutoMovieArchetypePoloMallet.Dimension
> {
  const length = { dimension: "length" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: headDiameter, right: 0.5 } as const);
  const end = ({ operator: "+", left: { operator: "*", left: headLength, right: 0.5 }, right: { operator: "*", left: headDiameter, right: -0.5 } } as const);
  const start = ({ operator: "+", left: { operator: "*", left: headLength, right: -0.5 }, right: { operator: "*", left: headDiameter, right: 0.5 } } as const);
  const cane = ({ operator: "+", left: length, right: -params.gripLength } as const);
  const wrapped = ({ operator: "*", left: gripDiameter, right: 0.5 } as const);
  const held = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "poloMallet",
    name: "poloMallet",
    draw,
    parts: [
      {
        id: "head",
        color: "#d9c7a0",
        density: params.headDensity,
        shape: {
          type: "strut",
          radius,
          round: true,
          from: { part: null, offset: { x: start, y: radius } },
          to: { part: null, offset: { x: end, y: radius } },
        },
      },
      {
        id: "shaft",
        color: "#c8a86b",
        shape: {
          type: "strut",
          radius: params.caneDiameter / 2,
          // Up from the top of the head's middle.
          from: { part: "head", axes: "model", offset: { y: radius } },
          to: { part: null, offset: { y: cane } },
        },
      },
      {
        id: "grip",
        color: "#2b2622",
        shape: {
          type: "strut",
          radius: wrapped,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        // A square loop hanging by one corner.
        id: "sling",
        color: "#4a3b2a",
        shape: {
          type: "path",
          radius: 0.004,
          closed: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: params.slingHeight / 2, y: -params.slingHeight / 2, z: 0 },
            { x: 0, y: -params.slingHeight, z: 0 },
            { x: -params.slingHeight / 2, y: -params.slingHeight / 2, z: 0 },
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: "grip", align: { y: "max" } },
        child: { part: "sling" },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "grip", axes: "model", facing: held },
        grip: "power",
        aperture: gripDiameter,
        length: params.gripLength,
      },
      {
        id: "sling",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "sling",
          offset: { y: -params.slingHeight / 2 },
          facing: held,
        },
        grip: "power",
        aperture: params.slingHeight,
        length: params.slingHeight,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          axes: "model",
          offset: { z: radius },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headLength,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
