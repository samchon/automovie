import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../sport/ball/AutoMovieArchetypeShuttlecock";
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
  const { corkDiameter, featherLength, skirtDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeShuttlecock.Dimension, number>
    >;
  const radius: number = corkDiameter / 2;
  const mount: number = radius * 0.68;
  const tip: number = skirtDiameter / 2;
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
      from: { part: null, offset: { x: tip, y: corkDiameter + featherLength } },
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
      stop: { plane: { part: null, offset: { y: radius * 1.55 } } },
    },
  };
  // Each vane fills 96 percent of its sixteenth of the skirt: 0.195090322 is
  // the half chord of that sector on a unit circle.
  const ends = [
    { at: root, half: 0.0012 },
    { at: top, half: tip * 0.195090322 * 0.96 },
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
          points: ends.flatMap(({ at, half }) => [
            { ...at, offset: { x: -0.00035, z: -half } },
            { ...at, offset: { x: 0.00035, z: -half } },
            { ...at, offset: { x: 0.00035, z: half } },
            { ...at, offset: { x: -0.00035, z: half } },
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
