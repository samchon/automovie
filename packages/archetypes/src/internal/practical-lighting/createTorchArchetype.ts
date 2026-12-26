import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { TORCH_MODELS } from "./TORCH_MODELS";
import { TORCH_UNITS } from "./TORCH_UNITS";

/**
 * A flashlight standing on its tail, its lens at the top and its switch raised
 * from the barrel by what it travels.
 */
export function createTorchArchetype(
  params: AutoMovieArchetypeTorch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTorch.Affordance,
  AutoMovieArchetypeTorch.Dimension
> {
  const colors: Readonly<Record<AutoMovieArchetypeTorch.Colored, string>> = {
    ...LIGHT_COLORS.torch,
    ...params.colors,
  };
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const headLength = { dimension: "headLength" } as const;
  const switchOffset = { dimension: "switchOffset" } as const;
  const switchTravel = { dimension: "switchTravel" } as const;
  const barrel = { operator: "-", left: length, right: headLength } as const;
  const radius = { dimension: "radius" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const switchDiameter = { dimension: "switchDiameter" } as const;
  const neck = { part: "barrel", align: { y: "max" } } as const;
  const down = { operator: "*", left: -1, right: switchOffset } as const;
  const side = { part: "barrel", align: { y: "max", z: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "torch",
    name: "torch",
    draw: {
      family: "torch",
      units: TORCH_UNITS,
      seed,
      fixed: { ...params, switchDiameter: params.switchDiameter ?? SWITCH },
      laws: { radius: { operator: "*", left: 0.5, right: diameter } },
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
          maximum: "radius",
          open: "both",
          source: "The pressed switch stays short of the barrel's axis.",
        },
        switchDiameter: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "diameter",
          open: "both",
          source: "The switch is narrower than the barrel.",
        },
      },
      // Both rows divide the barrel's length.
      constraints: [
        {
          terms: { switchOffset: 2, switchDiameter: -1 },
          minimum: 0,
          reason: "The switch lies on the barrel below the head.",
        },
        {
          terms: {
            length: 2,
            headLength: -2,
            switchOffset: -2,
            switchDiameter: -1,
          },
          minimum: 0,
          reason: "The switch lies on the barrel above the tail.",
        },
      ],
      choices: {
        source: specimenChoice<Dimension>(
          params.source,
          {},
          TORCH_UNITS,
          {
            headDiameter: {
              required: true,
              unit: "m",
              minimum: "diameter",
              maximum: null,
              source: "The head is at least as wide as the barrel.",
            },
          },
          {
            choices: {
              model: {
                value: params.model,
                options: {
                  twoCellD: { figures: TORCH_MODELS.twoCellD },
                  threeCellD: { figures: TORCH_MODELS.threeCellD },
                },
              },
            },
            fixes: ["length", "diameter", "headDiameter", "mass"],
          },
        ),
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
        color: colors.barrel,
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: headDiameter },
          from: neck,
          to: { part: null, offset: { y: length } },
        },
        color: colors.head,
      },
      {
        // As deep in the barrel as it stands out of it, so it ends flush.
        id: "button",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: switchDiameter },
          from: {
            ...side,
            offset: {
              y: down,
              z: { operator: "*", left: -1, right: switchTravel },
            },
          },
          to: { ...side, offset: { y: down, z: switchTravel } },
        },
        color: colors.button,
      },
    ],
    // The button is seated in the barrel by its travel so it finishes flush when pressed.
    fits: [{ parts: ["barrel", "button"], depth: switchTravel }],
    joints: [
      {
        id: "switch",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          ...side,
          offset: { y: down, z: switchTravel },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: switchTravel,
        carries: ["button"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "barrel",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: diameter,
        length: barrel,
      },
      {
        id: "lens",
        at: { part: "head", align: { y: "max" } },
      },
    ]),
    physics: { mass, material: "aluminium" },
  };
}

type Dimension = AutoMovieArchetypeTorch.Dimension;

/** Estimated diameter of a switch whose author states none, metres. */
const SWITCH: number = 0.012;
