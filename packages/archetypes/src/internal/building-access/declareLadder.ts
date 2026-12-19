import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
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
  // A measure of the ladder as a law of its drawn figures.
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { rungs, spacing, width, rungDiameter, pitch },
    );
  // The rails run one spacing past the last rung.
  const run = (factor: number): number =>
    law([
      { factor, powers: { rungs: 1, spacing: 1 } },
      { factor, powers: { spacing: 1 } },
    ]);
  const length: number = run(1);
  const radius: number = law([{ factor: 0.5, powers: { rungDiameter: 1 } }]);
  const color: string = "#b9bcc0";
  /** A point of the ladder's plane, whose `+Y` faces the climber and `-Z` runs up. */
  const on = (across: number, z: number): IAutoMovieModelAnchor => ({
    part: null,
    turn: { x: pitch },
    reach: { x: across, z },
  });
  // A rail's axis lies one radius outside the clear width.
  const beside = (side: number): number =>
    law([
      { factor: 0.5 * side, powers: { width: 1 } },
      { factor: 0.5 * side, powers: { rungDiameter: 1 } },
    ]);
  const sides = [
    { name: "left", across: beside(1) },
    { name: "right", across: beside(-1) },
  ] as const;
  const end = (side: number): number =>
    law([{ factor: 0.5 * side, powers: { width: 1 } }]);
  const top: number = run(-1);
  const middle: number = run(0.5);
  const over: number = law([
    { factor: 1, powers: { pitch: 1 } },
    { factor: 180 },
  ]);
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
            to: on(across, top),
          },
        }),
      ),
      {
        id: "rung",
        color,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: end(-1) } },
          to: { part: null, offset: { x: end(1) } },
        },
      },
    ],
    // One rung a spacing above the feet, then one a spacing apart upward. The
    // frame is the ladder's plane turned over, so its `+Z` runs up the rails.
    repeats: [
      {
        parts: ["rung"],
        at: { part: null, turn: { x: over }, reach: { z: spacing } },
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
            reach: { x: middle, z: across },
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
