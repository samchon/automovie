import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import type { IStreetFixtureChoices } from "./IStreetFixtureChoices";
import { TRAFFIC_CONE_PROPORTIONS } from "./TRAFFIC_CONE_PROPORTIONS";

/**
 * A square base plate under three round steps of equal height, each as wide as
 * the cone is at its middle.
 */
export function declareTrafficCone(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrafficCone.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const { height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTrafficCone.Dimension, number>
  >;
  const { base, foot, top, plate } = TRAFFIC_CONE_PROPORTIONS;
  // A length of the cone as its fixed share of the drawn height.
  const of = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { height: 1 } }] },
      { height },
    );
  const steps = [
    { step: "cone-1", below: "base", share: 1 / 6, color: "#ff6a13" },
    { step: "cone-2", below: "cone-1", share: 1 / 2, color: "#f2f2f2" },
    { step: "cone-3", below: "cone-2", share: 5 / 6, color: "#ff6a13" },
  ] as const;
  return {
    id,
    name: `traffic cone ${dimensions.choices.model}`,
    dimensions,
    parts: [
      {
        id: "base",
        color: "#1d1d1d",
        shape: {
          type: "box",
          width: of(base),
          height: of(plate),
          depth: of(base),
        },
      },
      ...steps.map(({ step, share, color }) => ({
        id: step,
        color,
        shape: {
          type: "cylinder" as const,
          radius: of((foot + (top - foot) * share) / 2),
          height: of((1 - plate) / 3),
        },
      })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...steps.map(({ step, below }) => ({
        parent: { part: below, align: { y: "max" as const } },
        child: { part: step, align: { y: "min" as const } },
      })),
    ],
    sites: [
      {
        id: "top",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cone-3",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
