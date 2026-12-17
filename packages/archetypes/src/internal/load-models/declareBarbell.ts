import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../gym/AutoMovieArchetypeBarbell";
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
  const inner: number = Math.max(0, grip / 2 - BARBELL_HAND);
  const outer: number = Math.min(collar, grip / 2 + BARBELL_HAND);
  const disc: number = collar + BARBELL_SHOULDER;
  const sides = [
    { name: "left", hand: "gripLeft", side: 1 },
    { name: "right", hand: "gripRight", side: -1 },
  ] as const;
  function bar(
    part: string,
    radius: number,
    from: number,
    to: number,
    color: string,
  ): IAutoMovieModelElement[] {
    return from === to
      ? []
      : [
          {
            id: part,
            color,
            shape: {
              type: "strut",
              radius,
              from: { part: null, offset: { x: from } },
              to: { part: null, offset: { x: to } },
            },
          },
        ];
  }
  return {
    id,
    name:
      dimensions.choices.kind === "mens" ? "men's barbell" : "women's barbell",
    dimensions,
    parts: [
      ...bar("shaft-middle", diameter / 2, -inner, inner, "#b8bcc2"),
      ...sides.flatMap(({ name, side }): IAutoMovieModelElement[] => [
        ...bar(
          `shaft-grip-${name}`,
          diameter / 2,
          side * inner,
          side * outer,
          "#b8bcc2",
        ),
        ...bar(
          `shaft-end-${name}`,
          diameter / 2,
          side * outer,
          side * collar,
          "#b8bcc2",
        ),
        ...bar(
          `sleeve-${name}`,
          BARBELL_SLEEVE / 2,
          side * collar,
          (side * length) / 2,
          "#b8bcc2",
        ),
        ...bar(
          `discs-${name}`,
          BARBELL_DISC / 2,
          side * disc,
          side * Math.min(length / 2, disc + load * BARBELL_THICK),
          "#2c2f33",
        ),
      ]),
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
          offset: { x: (side * grip) / 2 },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: diameter,
        length: BARBELL_HAND,
      }),
    ),
    physics: { mass: mass + 2 * load, material: "steel" },
  };
}
