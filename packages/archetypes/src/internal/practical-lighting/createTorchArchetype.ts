import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { TORCH_HEAD_DIAMETER } from "./TORCH_HEAD_DIAMETER";
import { TORCH_MODELS } from "./TORCH_MODELS";
import { TORCH_UNITS } from "./TORCH_UNITS";

/** A Maglite-style flashlight standing on its tail, its lens at the top. */
export function createTorchArchetype(
  params: AutoMovieArchetypeTorch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTorch.Affordance,
  AutoMovieArchetypeTorch.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const headLength = { dimension: "headLength" } as const;
  const switchOffset = { dimension: "switchOffset" } as const;
  const switchTravel = { dimension: "switchTravel" } as const;
  const barrel = { operator: "-", left: length, right: headLength } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const neck = { part: "barrel", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "torch",
    name: "torch",
    draw: {
      family: "torch",
      units: TORCH_UNITS,
      seed,
      fixed: params,
      limits: {
        headLength: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "length",
          open: "both",
          source: "The head leaves a positive barrel length.",
        },
        switchOffset: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "length",
          open: "both",
          source: "The switch sits along the barrel below the head.",
        },
        switchTravel: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "diameter",
          open: "both",
          source: "Switch travel stays within the barrel diameter.",
        },
      },
      constraints: [
        {
          terms: { length: 1, headLength: -1, switchOffset: -1 },
          minimum: 0,
          reason: "The switch lies on the barrel below the head.",
        },
      ],
      choices: {
        model: {
          value: params.model,
          options: {
            twoCellD: { figures: TORCH_MODELS.twoCellD },
            threeCellD: { figures: TORCH_MODELS.threeCellD },
          },
        },
      },
    },
    parts: [
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: barrel } },
        },
        color: "#2c2f33",
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: TORCH_HEAD_DIAMETER / 2,
          from: neck,
          to: { part: null, offset: { y: length } },
        },
        color: "#3a3d42",
      },
    ],
    joints: [
      {
        id: "switch",
        kind: "button",
        at: {
          part: "barrel",
          align: { y: "max", z: "max" },
          offset: {
            y: { operator: "*", left: -1, right: switchOffset },
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: switchTravel,
        carries: [],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: barrel,
      },
      {
        id: "lens",
        kind: "surface",
        direction: "along",
        at: { part: "head", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}
