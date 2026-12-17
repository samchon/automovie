import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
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
  const rise: number = Math.sqrt(featherLength ** 2 - (tip - mount) ** 2);
  // The quill seats below the base's top; its root continues the feather's
  // line, so the feather keeps BWF's length from the base's top to its tip.
  const seat: number = radius * 1.55;
  const root: number = mount - ((tip - mount) * (corkDiameter - seat)) / rise;
  // Each vane fills 96 percent of its sixteenth of the skirt: 0.195090322 is
  // the half chord of that sector on a unit circle.
  const ends = [
    { x: root, y: seat, half: 0.0012 },
    { x: tip, y: corkDiameter + rise, half: tip * 0.195090322 * 0.96 },
  ];
  const feathers: number[] = Array.from(
    { length: SHUTTLECOCK_FEATHERS },
    (_, i): number => i,
  );
  return {
    id,
    name: "badminton shuttlecock",
    dimensions,
    parts: [
      { id: "cork", color: "#ead9b8", shape: { type: "sphere", radius } },
      ...feathers.map(
        // The feather thickness and root width are provisional.
        (i): IAutoMovieModelElement => ({
          id: `feather-${i + 1}`,
          color: "#f4f1e9",
          density: 0.075,
          shape: {
            type: "convex",
            points: ends.flatMap(({ x, y, half }) => [
              { x: x - 0.00035, y, z: -half },
              { x: x + 0.00035, y, z: -half },
              { x: x + 0.00035, y, z: half },
              { x: x - 0.00035, y, z: half },
            ]),
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cork", align: { y: "min" } },
      },
      ...feathers.map(
        (i): IAutoMovieModelConnection => ({
          parent: { part: null, turn: { y: (-360 * i) / SHUTTLECOCK_FEATHERS } },
          child: { part: `feather-${i + 1}` },
        }),
      ),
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
