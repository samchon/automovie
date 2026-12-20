import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { CANOE_PADDLE_BANDS } from "./CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_UNITS } from "./CANOE_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";

/** A single-blade wooden canoe paddle with a transverse T-grip. */
export function createCanoePaddleArchetype(
  params: AutoMovieArchetypeCanoePaddle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCanoePaddle.Affordance,
  AutoMovieArchetypeCanoePaddle.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeCanoePaddle.Dimension> = {
    family: "canoePaddle",
    units: CANOE_PADDLE_UNITS,
    seed,
    fixed: params,
    bands: CANOE_PADDLE_BANDS,
  };
  // Fixed blade and overall dimensions from the 56-inch reference.
  const wood: string = "#b7854d";
  const shaft: number = 0.0155;
  const grip = { radius: 0.017, length: 0.11 };
  const tip: number = -0.5 * CANOE_PADDLE_BANDS.length.minimum;
  const shoulder: number = (tip + CANOE_PADDLE_BANDS.bladeLength.minimum);
  const top: number = (0.5 * CANOE_PADDLE_BANDS.length.minimum - grip.radius);
  // The shaft's two ends, read in the model's axes.
  const throat = { part: "shaft", align: { y: "min" }, axes: "model" } as const;
  const crown = { part: "shaft", align: { y: "max" }, axes: "model" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "canoePaddle",
    name: "canoe paddle",
    draw,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: null, offset: { x: shoulder } },
          to: { part: null, offset: { x: top } },
        },
        color: wood,
      },
      {
        id: "top-grip",
        shape: {
          type: "strut",
          radius: grip.radius,
          // Across the shaft's top end.
          from: { ...crown, offset: { z: -grip.length / 2 } },
          to: { ...crown, offset: { z: grip.length / 2 } },
        },
        color: "#5d3c25",
      },
      ...declarePaddleBlade<AutoMovieArchetypeCanoePaddle.Dimension>({
        id: "blade",
        shoulder,
        direction: -1,
        length: CANOE_PADDLE_BANDS.bladeLength.minimum,
        width: CANOE_PADDLE_BANDS.bladeWidth.minimum,
        ridge: 0.003,
        color: wood,
      }),
    ],
    sites: [
      {
        id: "shaftGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...throat,
          offset: { x: 0.24 },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 2 * shaft,
        length: 0.14,
      },
      {
        id: "topGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...crown,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 2 * grip.radius,
        length: grip.length,
      },
      {
        id: "bladeTip",
        kind: "surface",
        at: {
          part: null,
          offset: { x: tip },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: 0.66 * CANOE_PADDLE_BANDS.bladeWidth.minimum,
        depth: 0.009,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
