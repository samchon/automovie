import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { SKI_STANCE } from "./SKI_STANCE";
import { SKI_WIDTH } from "./SKI_WIDTH";

/**
 * A forebody and an afterbody of half the length each, meeting at the waist, the
 * tip toward -Z.
 */
export function declareSki(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSki.Dimension>,
  params: AutoMovieArchetypeSki.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSki.Affordance,
  AutoMovieArchetypeSki.Dimension
> {
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const red: string = "#d6202b";
  const fore: number = (SKI_WIDTH.tip + SKI_WIDTH.waist) / 2;
  const aft: number = (SKI_WIDTH.waist + SKI_WIDTH.tail) / 2;
  // The snow contact runs as far behind the stance as the waist lies before it.
  const contact: number = 2 * SKI_STANCE;
  const half = ({ operator: "*", left: length, right: 0.5 } as const);
  const up = { x: 0, y: 1, z: 0 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ski",
    name: "ski",
    draw,
    parts: [
      {
        id: "forebody",
        color: red,
        shape: {
          type: "box",
          width: fore,
          height: thickness,
          depth: half,
        },
      },
      {
        id: "afterbody",
        color: red,
        shape: { type: "box", width: aft, height: thickness, depth: half },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "forebody", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "forebody", align: { z: "max" } },
        child: { part: "afterbody", align: { z: "min" } },
      },
    ],
    sites: [
      {
        id: "stance",
        kind: "surface",
        at: {
          part: "afterbody",
          align: { y: "max", z: "min" },
          offset: { z: SKI_STANCE },
        },
        width: SKI_WIDTH.waist,
      },
      {
        id: "base",
        kind: "surface",
        at: {
          part: "afterbody",
          align: { y: "min", z: "min" },
          offset: { z: SKI_STANCE },
        },
        width: aft,
        depth: contact,
      },
      {
        id: "leftEdge",
        kind: "ledge",
        at: {
          part: "afterbody",
          align: { x: "max", y: "min", z: "min" },
          offset: { z: SKI_STANCE },
          facing: { out: up, along: { x: 0, y: 0, z: -1 } },
        },
        length: contact,
      },
      {
        id: "rightEdge",
        kind: "ledge",
        at: {
          part: "afterbody",
          align: { x: "min", y: "min", z: "min" },
          offset: { z: SKI_STANCE },
          facing: { out: up, along: { x: 0, y: 0, z: 1 } },
        },
        length: contact,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
