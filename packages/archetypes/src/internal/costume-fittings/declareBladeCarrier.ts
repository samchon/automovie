import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { touching } from "../contact-surfaces/touching";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_COLORS } from "./HOLSTER_COLORS";
import { HOLSTER_THROAT_COLOR } from "./HOLSTER_THROAT_COLOR";
import { UPRIGHT } from "./UPRIGHT";
import { declareSleeve } from "./declareSleeve";

/**
 * A scabbard or a sheath standing on its closed tip at the origin: a hollow body
 * under the lipped metal throat that holds the mouth and the hanger, one slot
 * for the blade running down through both.
 */
export function declareBladeCarrier(
  kind: AutoMovieArchetypeStageBladeCarrier.Kind,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    mass?: number;
    color?: string;
    throatColor?: string;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const wall = { dimension: "wall" } as const;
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
  const walls = { operator: "*", left: 2, right: wall } as const;
  const slot = {
    across: { operator: "-", left: thickness, right: walls },
    along: { operator: "-", left: width, right: walls },
  } as const;
  const color = params.color ?? HOLSTER_COLORS[kind];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: kind,
    draw,
    parts: [
      declareSleeve(
        "body",
        color,
        { across: thickness, along: width, height: body },
        wall,
      ),
      {
        id: "tip",
        color,
        shape: {
          type: "box",
          width: slot.across,
          height: wall,
          depth: slot.along,
        },
      },
      declareSleeve(
        "throat",
        params.throatColor ?? HOLSTER_THROAT_COLOR,
        { across: lippedWidth, along: lippedDepth, height: throat },
        // The blade's slot runs on through the lipped metal.
        {
          operator: "+",
          left: wall,
          right: { operator: "*", left: 0.5, right: throatLip },
        },
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { z: "min" }, turn: UPRIGHT },
      },
      {
        parent: { part: "body", align: { z: "min" }, turn: UPRIGHT },
        child: { part: "tip", align: { y: "min" } },
      },
      {
        parent: { part: "body", align: { z: "max" }, turn: UPRIGHT },
        child: { part: "throat", align: { z: "min" }, turn: UPRIGHT },
      },
    ],
    sites: touching([
      {
        id: "mouth",
        kind: "socket",
        at: { part: "throat", align: { z: "max" }, turn: UPRIGHT },
      },
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "throat",
          align: { x: "min" },
          axes: "model",
          facing: FACING_WEARER,
        },
      },
    ]),
    physics: params.mass === undefined ? null : { mass, material: "composite", acoustic: "soft" },
  };
}
