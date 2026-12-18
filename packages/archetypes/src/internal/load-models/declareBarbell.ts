import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../gym/AutoMovieArchetypeBarbell";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { BARBELL_BETWEEN } from "./BARBELL_BETWEEN";
import { BARBELL_DISC } from "./BARBELL_DISC";
import { BARBELL_HAND } from "./BARBELL_HAND";
import { BARBELL_SHOULDER } from "./BARBELL_SHOULDER";
import { BARBELL_SLEEVE } from "./BARBELL_SLEEVE";
import { BARBELL_THICK } from "./BARBELL_THICK";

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
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBarbell.Dimension,
    { kind: AutoMovieArchetypeBarbell.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  const { length, diameter, mass, grip, load } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBarbell.Dimension, number>
  >;
  const collar: number = BARBELL_BETWEEN / 2;
  /** Where each hand takes the shaft, and each sleeve's end. */
  const held = (side: 1 | -1): number =>
    sumArchetypeTerms([0.5 * side, grip]);
  const tip = (side: 1 | -1): number =>
    sumArchetypeTerms([0.5 * side, length]);
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  const along = (x: number): IAutoMovieModelAnchor => ({
    part: null,
    offset: { x },
  });
  /** A hand's width along the shaft from where the hand takes it. */
  const beside = (side: 1 | -1, out: 1 | -1): IAutoMovieModelAnchor => ({
    part: null,
    offset: { x: held(side) },
    reach: { x: side * out * BARBELL_HAND },
  });
  /** Where the shaft under a hand ends: past the hand, or at the collar. */
  const past = (side: 1 | -1): IAutoMovieModelAnchor => ({
    part: null,
    cast: {
      from: beside(side, -1),
      toward: { x: side, y: 0, z: 0 },
      stop: [
        // The plane turns before it reaches, so its `+Y` is the bar's `+X`.
        {
          plane: {
            part: null,
            offset: { x: held(side) },
            turn: { z: -90 },
            reach: { y: side * BARBELL_HAND },
          },
        },
        {
          plane: {
            part: null,
            offset: { x: side * collar },
            turn: { z: -90 },
          },
        },
      ],
    },
  });
  const sides = [
    { name: "left", hand: "gripLeft", side: 1 },
    { name: "right", hand: "gripRight", side: -1 },
  ] as const;
  function bar(
    part: string,
    radius: number,
    from: IAutoMovieModelAnchor,
    to: IAutoMovieModelAnchor,
    color: string,
    weight?: number,
  ): IAutoMovieModelElement {
    return {
      id: part,
      color,
      ...(weight === undefined ? {} : { mass: weight }),
      shape: { type: "strut", radius, from, to },
    };
  }
  /** Discs on a sleeve from its shoulder, as thick as their load makes them. */
  function discs(name: string, side: 1 | -1): IAutoMovieModelElement {
    const shoulder: IAutoMovieModelAnchor = {
      part: null,
      offset: { x: side * collar },
      reach: { x: side * BARBELL_SHOULDER },
    };
    return bar(
      `discs-${name}`,
      BARBELL_DISC / 2,
      shoulder,
      {
        part: null,
        cast: {
          from: shoulder,
          toward: { x: side, y: 0, z: 0 },
          // Never past the sleeve's end.
          stop: [
            {
              distance: sumArchetypeTerms([BARBELL_THICK, load]),
              from: shoulder,
            },
            {
              plane: {
                part: null,
                offset: { x: tip(side) },
                turn: { z: -90 },
              },
            },
          ],
        },
      },
      "#2c2f33",
      load,
    );
  }
  // The bar's pieces weigh the bar's mass together; each side's discs weigh
  // what is loaded on it.
  const pieces: IAutoMovieModelElement[] = [
    bar(
      "shaft-middle",
      radius,
      beside(-1, -1),
      beside(1, -1),
      "#b8bcc2",
    ),
    ...sides.flatMap(({ name, side }): IAutoMovieModelElement[] => [
      bar(
        `shaft-grip-${name}`,
        radius,
        beside(side, -1),
        past(side),
        "#b8bcc2",
      ),
      // A grip that reaches the collar leaves no shaft beyond it.
      {
        id: `shaft-end-${name}`,
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius,
          from: past(side),
          to: along(side * collar),
          vanish: true,
        },
      },
      bar(
        `sleeve-${name}`,
        BARBELL_SLEEVE / 2,
        along(side * collar),
        along(tip(side)),
        "#b8bcc2",
      ),
    ]),
  ];
  return {
    id,
    name:
      dimensions.choices.kind === "mens" ? "men's barbell" : "women's barbell",
    dimensions,
    parts: [
      ...pieces,
      // An empty bar carries no discs.
      ...(load === 0
        ? []
        : sides.map(({ name, side }) => discs(name, side))),
    ],
    sites: sides.map(
      ({
        hand,
        side,
      }): IAutoMovieModelSite<AutoMovieArchetypeBarbell.Affordance> => ({
        id: hand,
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { x: held(side) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: diameter,
        length: BARBELL_HAND,
      }),
    ),
    physics: {
      shares: [
        {
          parts: pieces.map((piece: IAutoMovieModelElement): string => piece.id),
          mass,
        },
      ],
      material: "steel",
    },
  };
}
