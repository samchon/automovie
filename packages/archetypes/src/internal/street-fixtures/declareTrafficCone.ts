import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../architecture/structure/AutoMovieArchetypeStreetFixture";
import type { AutoMovieArchetypeTrafficCone } from "../../architecture/structure/AutoMovieArchetypeTrafficCone";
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
          width: base * height,
          height: plate * height,
          depth: base * height,
        },
      },
      ...steps.map(({ step, share, color }) => ({
        id: step,
        color,
        shape: {
          type: "cylinder" as const,
          radius: ((foot + (top - foot) * share) * height) / 2,
          height: ((1 - plate) * height) / 3,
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
