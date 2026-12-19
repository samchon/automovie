import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { SHUTTLECOCK_FEATHERS } from "./SHUTTLECOCK_FEATHERS";

/**
 * A cork ball with its nose at the origin and a skirt of feathers that opens
 * from its top.
 */
export function declareShuttlecock(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeShuttlecock.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeShuttlecock.Dimension, number>
  >;
  const { corkDiameter, featherLength, mass, vaneTipHalfChord } = values;
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeShuttlecock.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const radius: number = sum({
    factor: 1 / 2,
    powers: { corkDiameter: 1 },
  });
  // The quills mount 0.68 of the cork's radius from its axis.
  const mount: number = sum({ factor: 0.68 / 2, powers: { corkDiameter: 1 } });
  const tip: number = sum({ factor: 0.5, powers: { skirtDiameter: 1 } });
  const crest: number = sum(
    { factor: 1, powers: { corkDiameter: 1 } },
    { factor: 1, powers: { featherLength: 1 } },
  );
  const seat: number = sum({ factor: 1.55 / 2, powers: { corkDiameter: 1 } });
  // The base's top, where the feather's length starts.
  const base: IAutoMovieModelAnchor = {
    part: null,
    offset: { x: mount, y: corkDiameter },
  };
  // The tip stands at the feather's length from the base's top, straight above
  // the skirt's rim.
  const top: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: { part: null, offset: { x: tip, y: crest } },
      toward: { x: 0, y: -1, z: 0 },
      stop: { distance: featherLength, from: base },
    },
  };
  // The quill seats below the base's top; its root continues the feather's
  // line, so the feather keeps BWF's length from the base's top to its tip.
  const root: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: top,
      toward: { to: base },
      stop: { plane: { part: null, offset: { y: seat } } },
    },
  };
  const ends = [
    { at: root, low: -0.0012, high: 0.0012 },
    {
      at: top,
      low: sum({ factor: -1, powers: { vaneTipHalfChord: 1 } }),
      high: vaneTipHalfChord,
    },
  ];
  return {
    id,
    name: "badminton shuttlecock",
    dimensions,
    parts: [
      { id: "cork", color: "#ead9b8", shape: { type: "sphere", radius } },
      {
        // The feather thickness and root width are provisional.
        id: "feather",
        color: "#f4f1e9",
        density: 0.075,
        shape: {
          type: "convex",
          points: ends.flatMap(({ at, low, high }) => [
            { ...at, offset: { x: -0.00035, z: low } },
            { ...at, offset: { x: 0.00035, z: low } },
            { ...at, offset: { x: 0.00035, z: high } },
            { ...at, offset: { x: -0.00035, z: high } },
          ]),
        },
      },
    ],
    repeats: [
      {
        parts: ["feather"],
        course: { type: "circle", clockwise: true },
        count: SHUTTLECOCK_FEATHERS,
        first: 1,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cork", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "cork", facing: { out: { x: 0, y: -1, z: 0 } } },
        grip: "power",
        aperture: corkDiameter,
      },
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
        at: {
          part: "cork",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
