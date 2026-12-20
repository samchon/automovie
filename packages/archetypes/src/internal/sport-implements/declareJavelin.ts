import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_CORD_WIDTH } from "./JAVELIN_CORD_WIDTH";

/**
 * A shaft standing on its point, with a cord grip about its centre of gravity.
 * The shaft lies in two lengths that meet there, so the whole balances where
 * the rule places it. The cord weighs nothing, its mass unread.
 */
export function declareJavelin(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeJavelin.Dimension>,
  params: AutoMovieArchetypeJavelin.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJavelin.Affordance,
  AutoMovieArchetypeJavelin.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const balance = { dimension: "balance" } as const;
  const mass = { dimension: "mass" } as const;
  const { kind } = params;
  const width: number = JAVELIN_CORD_WIDTH[kind];
  const cord = ({ operator: "+", left: diameter, right: 2 * params.cordThickness } as const);
  const lower = ({ operator: "+", left: balance, right: -width / 2 } as const);
  const upper = ({ operator: "+", left: balance, right: width / 2 } as const);
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  const wrapped = ({ operator: "*", left: cord, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "javelin",
    name: `${kind}'s javelin`,
    draw,
    parts: [
      {
        id: "shaft",
        color: "#c9ccd1",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: balance } },
        },
      },
      {
        id: "tail",
        color: "#c9ccd1",
        shape: {
          type: "strut",
          radius,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        id: "cord",
        color: "#2c2f33",
        density: 0,
        shape: {
          type: "strut",
          radius: wrapped,
          from: { part: null, offset: { y: lower } },
          to: { part: null, offset: { y: upper } },
        },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cord",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: cord,
        length: width,
      },
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: {
      mass,
      balance: {
        at: { part: null, offset: { y: balance } },
        against: ["tail"],
      },
      material: "composite",
      acoustic: "metal",
    },
  };
}
