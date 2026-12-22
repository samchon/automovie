import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
  const wood: string = "#b7854d";
  const shaft: number = 0.0155;
  const grip = { radius: 0.017, length: 0.11 };
  const hold: number = 0.14;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeCanoePaddle.Dimension> = {
    family: "canoePaddle",
    units: CANOE_PADDLE_UNITS,
    seed,
    fixed: params,
    bands: CANOE_PADDLE_BANDS,
    limits: {
      gripSetback: {
        minimum: hold / 2, maximum: "length", unit: "m", required: true,
        source: "Measure from the blade's shoulder to the middle of the paddler's lower hand.",
      },
    },
    constraints: [
      {
        terms: { length: 1, bladeLength: -1, gripSetback: -1 },
        minimum: hold / 2 + 2 * grip.radius,
        reason: "The lower hand holds the shaft below the T-grip.",
      },
    ],
  };
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const length = { dimension: "length" } as const;
  const tip = scaled(-0.5, length);
  const shoulder = sum(tip, bladeLength);
  const top = difference(scaled(0.5, length), grip.radius);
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
        length: bladeLength,
        width: bladeWidth,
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
          offset: { x: { dimension: "gripSetback" } },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 2 * shaft,
        length: hold,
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
        width: scaled(0.66, bladeWidth),
        depth: 0.009,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
