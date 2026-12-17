import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";
import { addArchetypeBuilderPart } from "./addArchetypeBuilderPart";

/** Place a cylinder or capsule between the authored endpoints. */
export function appendArchetypeRod(
  inventory: IArchetypeBuilderParts,
  id: string,
  radius: number,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  options?: AutoMovieArchetypeBuilder.IOptions & { round?: boolean },
): void {
  const span: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(to, from);
  addArchetypeBuilderPart(
    inventory,
    id,
    {
      type: "primitive",
      shape: {
        type: options?.round === true ? "capsule" : "cylinder",
        radius,
        height: AutoMovieCoreVector3.length(span),
      },
    },
    AutoMovieCoreVector3.scale(AutoMovieCoreVector3.add(from, to), 0.5),
    AutoMovieCoreMath.rotationBetween({ x: 0, y: 1, z: 0 }, span),
    options,
  );
}
