import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { KAYAK_PADDLE_BANDS } from "./KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_UNITS } from "./KAYAK_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";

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
  };
  const length = { dimension: "length" } as const;
  // The shaft's 29 mm diameter is authored.
  const diameter: number = 0.029;
  const shoulder = {
    operator: "-",
    left: { operator: "*", left: 0.5, right: length },
    right: KAYAK_PADDLE_BANDS.bladeLength.minimum,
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
          length: KAYAK_PADDLE_BANDS.bladeLength.minimum,
          width: KAYAK_PADDLE_BANDS.bladeWidth.minimum,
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
            offset: { x: sign * 0.27 },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -sign, y: 0, z: 0 },
            },
          },
          grip: "power",
          aperture: diameter,
          length: 0.15,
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
          width: 0.66 * KAYAK_PADDLE_BANDS.bladeWidth.minimum,
          depth: 0.009,
        },
      ],
    ),
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "plastic" },
  };
}
