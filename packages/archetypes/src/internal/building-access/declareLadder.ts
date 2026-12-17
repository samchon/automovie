import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../architecture/structure/AutoMovieArchetypeLadder";
import type { ILadderChoices } from "./ILadderChoices";

/**
 * Two round rails with rungs between them, one spacing apart from one spacing
 * above the feet to one below the rails' tops.
 */
export function declareLadder(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeLadder.Dimension,
    ILadderChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLadder.Affordance,
  AutoMovieArchetypeLadder.Dimension
> {
  const { rungs, spacing, width, rungDiameter, pitch, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeLadder.Dimension, number>
    >;
  const length: number = (rungs + 1) * spacing;
  const radius: number = rungDiameter / 2;
  const color: string = "#b9bcc0";
  /** A point of the ladder's plane, whose `+Y` faces the climber and `-Z` runs up. */
  const on = (across: number, up: number): IAutoMovieModelAnchor => ({
    part: null,
    turn: { x: pitch },
    reach: { x: across, z: -up },
  });
  const sides = [
    { name: "left", across: width / 2 + radius },
    { name: "right", across: -(width / 2 + radius) },
  ] as const;
  return {
    id,
    name: `${dimensions.choices.kind} ladder`,
    dimensions,
    parts: [
      ...sides.map(
        ({ name, across }): IAutoMovieModelElement => ({
          id: `rail-${name}`,
          color,
          shape: {
            type: "strut",
            radius,
            from: on(across, 0),
            to: on(across, length),
          },
        }),
      ),
      {
        id: "rung",
        color,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: -width / 2 } },
          to: { part: null, offset: { x: width / 2 } },
        },
      },
    ],
    // One rung a spacing above the feet, then one a spacing apart upward. The
    // frame is the ladder's plane turned over, so its `+Z` runs up the rails.
    repeats: [
      {
        parts: ["rung"],
        at: { part: null, turn: { x: pitch + 180 }, reach: { z: spacing } },
        course: { type: "line", along: "z", align: "min" },
        count: rungs,
        spacing,
        first: 1,
        mass,
        sites: [
          {
            id: "rung",
            kind: "bar",
            materialPart: "rung",
            symmetry: "round",
            at: { part: null, turn: { x: 180 } },
            grip: "power",
            aperture: rungDiameter,
            length: width,
          },
        ],
      },
    ],
    sites: [
      ...sides.map(
        ({
          name,
          across,
        }): IAutoMovieModelSite<AutoMovieArchetypeLadder.Affordance> => ({
          id: `${name}Rail`,
          kind: "bar",
          symmetry: "round",
          at: {
            part: null,
            turn: { x: pitch, y: 90 },
            reach: { x: length / 2, z: across },
          },
          grip: "power",
          aperture: rungDiameter,
          length,
        }),
      ),
    ],
    physics: { material: "aluminium" },
  };
}
