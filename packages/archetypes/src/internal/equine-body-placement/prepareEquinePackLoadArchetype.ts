import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeEquinePackLoad } from "../../models/animals/equine/AutoMovieArchetypeEquinePackLoad";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

type Dimension = AutoMovieArchetypeEquinePackLoad.Dimension;

/** The same box for either side of a pack saddle, no larger than its pad. */
export function prepareEquinePackLoadArchetype(
  horse: AutoMovieArchetype<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  load: AutoMovieArchetypeEquinePackLoad.ILoad,
): AutoMovieArchetype.IAdmission<AutoMovieArchetypeEquinePackLoad.IPrepared> {
  const pad: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> =
    horse.affordanceResult("leftLoad");
  if (!pad.success) return pad;
  // A side of the box is longer than nothing, so each band starts above zero.
  const dimensions = AutoMovieCoreModelCompiler.draw<Dimension>({
    family: "packLoad",
    units: { length: "m", height: "m", thickness: "m" },
    fixed: load,
    bands: {
      length: AutoMovieArchetypeBand.metres(
        Number.MIN_VALUE,
        pad.value.width!,
        "the pad's length along the back",
      ),
      height: AutoMovieArchetypeBand.metres(
        Number.MIN_VALUE,
        pad.value.depth!,
        "the pad's run down the side",
      ),
      thickness: AutoMovieCoreModelCompiler.fixedBand(load.thickness, {
        minimum: Number.MIN_VALUE,
        unit: "m",
        source: "the author's load",
      }),
    },
  });
  if (!dimensions.success) return dimensions;
  const box: AutoMovieArchetype.IConstruction<"base", Dimension> =
    AutoMovieArchetype.compile(declarePackLoad(dimensions.value, load.mass));
  if (!box.success) return box;
  return {
    success: true,
    value: { models: { leftLoad: box.value, rightLoad: box.value } },
  };
}

/** A box on the pad's outer face, `+X` along the back and `+Y` out. */
function declarePackLoad(
  dimensions: IAutoMovieModelDimensions<Dimension>,
  mass: number,
): IAutoMovieModelDeclaration<"base", Dimension> {
  const { length, height, thickness } = dimensions.values as Readonly<
    Record<Dimension, number>
  >;
  return {
    name: "pack load",
    dimensions,
    parts: [
      {
        id: "load",
        shape: { type: "box", width: length, height: thickness, depth: height },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "load", align: { y: "min" } },
      },
    ],
    sites: [{ id: "base", kind: "surface", at: { part: null } }],
    physics: { mass, material: "wood" },
  };
}
