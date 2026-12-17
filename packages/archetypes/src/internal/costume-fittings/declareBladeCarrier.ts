import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeCarrier } from "../../weapons/AutoMovieArchetypeStageBladeCarrier";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_THROAT } from "./HOLSTER_THROAT";
import { HOLSTER_THROAT_LIP } from "./HOLSTER_THROAT_LIP";

/**
 * A scabbard or a sheath standing on its tip at the origin, its body under the
 * lipped metal throat that holds the mouth and the hanger.
 */
export function declareBladeCarrier(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageBladeCarrier.Dimension,
    object
  >,
  kind: AutoMovieArchetypeStageBladeCarrier.Kind,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeCarrier.Affordance,
  AutoMovieArchetypeStageBladeCarrier.Dimension
> {
  const { length, width, thickness, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageBladeCarrier.Dimension, number>
  >;
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: "body",
        color: "#4a3426",
        shape: {
          type: "box",
          width: thickness,
          height: length - HOLSTER_THROAT,
          depth: width,
        },
      },
      {
        id: "throat",
        color: "#8a8d91",
        shape: {
          type: "box",
          width: thickness + HOLSTER_THROAT_LIP,
          height: HOLSTER_THROAT,
          depth: width + HOLSTER_THROAT_LIP,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "throat", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "mouth",
        kind: "socket",
        at: { part: "throat", align: { y: "max" } },
      },
      {
        id: "belt",
        kind: "hook",
        at: { part: "throat", align: { x: "min" }, facing: FACING_WEARER },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
