import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";
import { addArchetypeBuilderPart } from "./addArchetypeBuilderPart";

/** Place a cylinder or capsule between the authored endpoints. */
export function appendArchetypeRod(inventory: IArchetypeBuilderParts, id: string, radius: number, from: IAutoMovieVector3, to: IAutoMovieVector3, options?: AutoMovieArchetypeBuilder.IOptions & { round?: boolean }): void {
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
  addArchetypeBuilderPart(
    inventory,
    id,
    {
      type: "primitive",
      shape: {
        type: options?.round === true ? "capsule" : "cylinder",
        radius,
        height: AutoMovieEngineVector3.length(span),
      },
    },
    AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
    AutoMovieEngineMath.rotationBetween({ x: 0, y: 1, z: 0 }, span),
    options,
  );
}
