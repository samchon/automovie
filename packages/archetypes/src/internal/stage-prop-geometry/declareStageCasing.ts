import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { STAGE_CASING } from "./STAGE_CASING";

/** A rim, a body and an open neck stacked upright from the floor. */
export function declareStageCasing(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStageCasing.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageCasing.Affordance,
  AutoMovieArchetypeStageCasing.Dimension
> {
  const { length, base, rim, neck, neckLength, mass } = STAGE_CASING;
  const lip: number = 0.0012;
  const body: number = length - neckLength;
  return {
    type: "model",
    location,
    id: id ?? "stageCasing",
    name: "spent .30-06 casing",
    draw,
    parts: [
      {
        id: "rim",
        color: "#b8913a",
        shape: { type: "cylinder", radius: rim / 2, height: lip },
      },
      {
        id: "body",
        color: "#c9a24a",
        shape: { type: "cylinder", radius: base / 2, height: body - lip },
      },
      {
        id: "neck",
        color: "#c9a24a",
        shape: { type: "cylinder", radius: neck / 2, height: neckLength },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "rim", align: { y: "min" } } },
      {
        parent: { part: "rim", align: { y: "max" } },
        child: { part: "body", align: { y: "min" } },
      },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "neck", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: body / 2 },
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "precision",
        aperture: base,
        length: body - lip,
      },
      {
        id: "mouth",
        kind: "socket",
        at: { part: "neck", align: { y: "max" } },
      },
    ],
    physics: {
      mass,
      // The material table has no brass; steel is the nearest metal.
      material: "steel",
    },
  };
}
