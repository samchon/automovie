import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { KAYAK_PADDLE_BANDS } from "./KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_UNITS } from "./KAYAK_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";

/** Length of the shaft each hand holds, metres. */
const HOLD: number = 0.15;

/** A straight kayak paddle with two non-feathered blades. */
export function createKayakPaddleArchetype(
  params: AutoMovieArchetypeKayakPaddle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKayakPaddle.Affordance,
  AutoMovieArchetypeKayakPaddle.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeKayakPaddle.Dimension> = {
    family: "kayakPaddle",
    units: KAYAK_PADDLE_UNITS,
    seed,
    fixed: params,
    bands: KAYAK_PADDLE_BANDS,
    limits: {
      gripSpacing: {
        minimum: HOLD, maximum: "length", unit: "m", required: true,
        source: "Measure between the middles of the paddler's two hands.",
      },
    },
    // @todo The compiler has no check that a grip's extent lies wholly on its
    // carrier. Once it has, each grip is declared on the shaft and this sum
    // goes.
    constraints: [
      {
        terms: { length: 1, bladeLength: -2, gripSpacing: -1 },
        minimum: HOLD,
        reason: "Both hands hold the shaft between the blades.",
      },
    ],
  };
  const length = { dimension: "length" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  // The shaft's 29 mm diameter is authored.
  const diameter: number = 0.029;
  const shoulder = {
    operator: "-",
    left: { operator: "*", left: 0.5, right: length },
    right: bladeLength,
  } as const;
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kayakPaddle",
    name: "kayak paddle",
    draw,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x: { operator: "*", left: -1, right: shoulder } } },
          to: { part: null, offset: { x: shoulder } },
        },
        color: "#353b40",
      },
      ...sides.flatMap(([side, sign]) =>
        declarePaddleBlade<AutoMovieArchetypeKayakPaddle.Dimension>({
          id: `${side}-blade`,
          shoulder: { operator: "*", left: sign, right: shoulder },
          direction: sign,
          length: bladeLength,
          width: bladeWidth,
          ridge: 0.011,
          color: "#e3af2b",
        }),
      ),
    ],
    sites: sides.flatMap(
      ([
        side,
        sign,
      ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeKayakPaddle.Affordance>, AutoMovieArchetypeKayakPaddle.Dimension>[] => [
        {
          id: `${side}Grip`,
          kind: "handle",
          symmetry: "round",
          at: {
            part: null,
            offset: { x: { operator: "*", left: sign / 2, right: { dimension: "gripSpacing" } } },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -sign, y: 0, z: 0 },
            },
          },
          grip: "power",
          aperture: diameter,
          length: HOLD,
        },
        {
          id: `${side}Tip`,
          kind: "surface",
          at: {
            part: null,
            offset: { x: { operator: "*", left: 0.5 * sign, right: length } },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          width: { operator: "*", left: 0.66, right: bladeWidth },
          depth: 0.009,
        },
      ],
    ),
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "plastic" },
  };
}
