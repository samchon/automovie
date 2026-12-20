import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { BARBELL_BETWEEN } from "./BARBELL_BETWEEN";
import { BARBELL_SHOULDER } from "./BARBELL_SHOULDER";
import { BARBELL_SLEEVE } from "./BARBELL_SLEEVE";

/**
 * A steel bar with a sleeve at each end and the discs loaded on them.
 *
 * The shaft is in pieces, one centred on each hand, so that the collider
 * nearest a grip is the shaft the hand closes on and never a disc.
 *
 * The bar's pieces weigh `mass` together and each side's discs weigh `load`, so
 * the whole weighs their sum, which the compiler reports as the `mass`
 * dimension.
 */
export function declareBarbell(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBarbell.Dimension>,
  params: AutoMovieArchetypeBarbell.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const grip = { dimension: "grip" } as const;
  const hand = { dimension: "hand" } as const;
  const load = { dimension: "load" } as const;
  const disc = { dimension: "disc" } as const;
  const stack = { dimension: "stack" } as const;
  type Dimension = AutoMovieArchetypeBarbell.Dimension;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Anchor = IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const collar = BARBELL_BETWEEN / 2;
  const sides = [
    { name: "left", site: "gripLeft", side: 1 },
    { name: "right", site: "gripRight", side: -1 },
  ] as const;
  const edge = (side: number, end: number): Anchor => ({
    part: null,
    offset: { x: { operator: "*", left: side * 0.5, right: grip } },
    reach: { x: { operator: "*", left: side * end * 0.5, right: hand } },
  });
  const pieces: Part[] = [
    {
      id: "shaft-middle", color: "#b8bcc2",
      shape: { type: "strut", radius, from: edge(-1, -1), to: edge(1, -1) },
    },
    ...sides.flatMap(({ name, side }): Part[] => [
      {
        id: `shaft-grip-${name}`, color: "#b8bcc2",
        shape: { type: "strut", radius, from: edge(side, -1), to: edge(side, 1) },
      },
      {
        id: `shaft-end-${name}`, color: "#b8bcc2",
        shape: {
          type: "strut", radius, from: edge(side, 1), vanish: true,
          to: { part: null, offset: { x: side * collar } },
        },
      },
      {
        id: `sleeve-${name}`, color: "#b8bcc2",
        shape: {
          type: "strut", radius: BARBELL_SLEEVE / 2,
          from: { part: null, offset: { x: side * collar } },
          to: { part: null, offset: { x: { operator: "*", left: side * 0.5, right: length } } },
        },
      },
    ]),
  ];
  const rim = { inner: BARBELL_SLEEVE / 2, outer: { operator: "*", left: 0.5, right: disc } } as const;
  const loaded = params.load === 0 ? [] : sides;
  return {
    type: "model", location: params.location, id: params.id ?? "barbell",
    name: params.kind === "mens" ? "men's barbell" : "women's barbell",
    draw,
    parts: [
      ...pieces,
      ...loaded.map(({ name }): Part => ({
        id: `discs-${name}`, color: "#2c2f33", mass: load,
        shape: {
          type: "tube", segments: 32,
          stations: [{ ...rim, y: 0 }, { ...rim, y: stack }],
        },
      })),
    ],
    connections: loaded.map(({ name, side }) => ({
      parent: {
        part: null, offset: { x: side * (collar + BARBELL_SHOULDER) },
        turn: { z: -90 * side },
      },
      child: { part: `discs-${name}`, align: { y: "min" as const } },
    })),
    sites: sides.map(({ site, side }) => ({
      id: site, kind: "handle" as const, symmetry: "round" as const,
      at: {
        part: null,
        offset: { x: { operator: "*" as const, left: 0.5 * side, right: grip } },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "power" as const, aperture: diameter, length: hand,
    })),
    physics: { shares: [{ parts: pieces.map(({ id }) => id), mass }], material: "steel" },
  };
}
