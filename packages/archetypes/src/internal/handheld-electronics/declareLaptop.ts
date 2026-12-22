import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { declareKeyboard } from "./declareKeyboard";

const COLOR: string = "#8a8d91";

/**
 * A keyboard deck with a lid of the same plan, whose bottom edge meets the
 * deck's rear top edge at the open angle. The lid's face is all screen.
 *
 * @param palmRestDepth Depth of a palm rest strip in front of the keys, metres;
 *   zero or absent leaves the key field where it is.
 */
export function declareLaptop(
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeKeyboard.Dimension>, "type" | "id" | "location" | "draw">,
  palmRestDepth: number = 0,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const lidThickness = { dimension: "lidThickness" } as const;
  const lidMass = { dimension: "lidMass" } as const;
  const opening = { dimension: "opening" } as const;
  const deck = declareKeyboard(header, "laptop", COLOR, palmRestDepth);
  return {
    ...deck,
    parts: [
      ...deck.parts,
      {
        id: "lid",
        shape: {
          type: "box",
          width,
          height: depth,
          depth: lidThickness,
        },
        mass: lidMass,
        color: COLOR,
      },
    ],
    connections: [
      ...deck.connections!,
      {
        parent: {
          part: "base",
          align: { y: "max", z: "min" },
          turn: { x: { operator: "-", left: 90, right: opening } },
        },
        child: { part: "lid", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      ...deck.sites!,
      {
        id: "screen",
        kind: "surface",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
      },
      {
        id: "lid",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: lidThickness,
        length: { operator: "/", left: width, right: 3 },
      },
    ],
  };
}
