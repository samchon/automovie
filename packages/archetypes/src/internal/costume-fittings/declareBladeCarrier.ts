import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { FACING_WEARER } from "./FACING_WEARER";

/**
 * A scabbard or a sheath standing on its tip at the origin, its body under the
 * lipped metal throat that holds the mouth and the hanger.
 */
export function declareBladeCarrier(
  kind: AutoMovieArchetypeStageBladeCarrier.Kind,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string; mass?: number },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const throat = { dimension: "throat" } as const;
  const throatLip = { dimension: "throatLip" } as const;
  const mass = { dimension: "mass" } as const;
  const body = { operator: "-", left: length, right: throat } as const;
  const lippedWidth = {
    operator: "+",
    left: thickness,
    right: throatLip,
  } as const;
  const lippedDepth = { operator: "+", left: width, right: throatLip } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: kind,
    draw,
    parts: [
      {
        id: "body",
        color: "#4a3426",
        shape: {
          type: "box",
          width: thickness,
          height: body,
          depth: width,
        },
      },
      {
        id: "throat",
        color: "#8a8d91",
        shape: {
          type: "box",
          width: lippedWidth,
          height: throat,
          depth: lippedDepth,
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
    physics: params.mass === undefined ? null : { mass, material: "composite", acoustic: "soft" },
  };
}
