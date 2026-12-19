import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";

/** A wall plate with a rocker or a round button standing on it, pressed in. */
export function declareSwitch(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSwitch.Dimension,
    { kind: AutoMovieArchetypeSwitch.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwitch.Affordance,
  AutoMovieArchetypeSwitch.Dimension
> {
  const { height, size, width, travel, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSwitch.Dimension, number>
  >;
  const rocker: boolean = dimensions.choices.kind === "rocker";
  const out = { x: 0, y: 0, z: 1 } as const;
  // A measure of the control as a law of its drawn figures.
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, { size, width });
  // The plate stands 15 mm past the face on every side.
  const plateWidth: number = law([
    { factor: 1, powers: { width: 1 } },
    { factor: 0.03 },
  ]);
  const plateHeight: number = law([
    { factor: 1, powers: { size: 1 } },
    { factor: 0.03 },
  ]);
  const radius: number = law([{ factor: 0.5, powers: { size: 1 } }]);
  return {
    id,
    name: rocker ? "light switch" : "call button",
    dimensions,
    parts: [
      {
        id: "plate",
        color: "#e9e6df",
        shape: {
          type: "box",
          width: plateWidth,
          height: plateHeight,
          depth: 0.004,
        },
      },
      rocker
        ? {
            id: "face",
            color: "#f7f5f0",
            shape: { type: "box", width, height: size, depth: 0.006 },
          }
        : {
            id: "face",
            color: "#c9ccd1",
            shape: {
              type: "strut",
              radius,
              from: { part: "plate", align: { z: "max" } },
              to: { part: "plate", align: { z: "max" }, offset: { z: 0.006 } },
            },
          },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "plate", align: { z: "min" } },
      },
      ...(rocker
        ? [
            {
              parent: { part: "plate", align: { z: "max" as const } },
              child: { part: "face", align: { z: "min" as const } },
            },
          ]
        : []),
    ],
    joints: [
      {
        id: "press",
        kind: "button",
        at: {
          part: "plate",
          align: { z: "max" },
          offset: { z: 0.006 },
          facing: { out },
        },
        travel,
        carries: ["face"],
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
