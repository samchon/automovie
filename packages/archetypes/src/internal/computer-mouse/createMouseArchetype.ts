import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { boxPart } from "../device-parts/boxPart";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { placeAt } from "../device-parts/placeAt";
import { chamferedXZ, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { MOUSE_UNITS } from "./MOUSE_UNITS";

type Dimension = AutoMovieArchetypeComputerMouse.Dimension;

/** A mouse whose buttons and wheel point `+Z`, or the flat pad it slides on. */
export function createMouseArchetype(
  params: AutoMovieArchetypeComputerMouse.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeComputerMouse.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const wheelRadius = { dimension: "wheelRadius" } as const;
  const wheelWidth = { dimension: "wheelWidth" } as const;
  const clickTravel = { dimension: "clickTravel" } as const;
  const padWidth = { dimension: "padWidth" } as const;
  const padDepth = { dimension: "padDepth" } as const;
  const padThickness = { dimension: "padThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeComputerMouse.Kind>(
    "computerMouse",
    MOUSE_UNITS,
    {
      mouse: [
        "width",
        "length",
        "height",
        "wheelRadius",
        "wheelWidth",
        "clickTravel",
        "mass",
      ],
      mousepad: ["padWidth", "padDepth", "padThickness", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "mouse"
      ? [
          {
            terms: { height: 0.15, clickTravel: -1 },
            minimum: 0,
            reason: "A pressed button stays above the body it sits on.",
          },
        ]
      : [],
  );
  if (params.kind === "mousepad")
    return {
      type: "model",
      location: params.location,
      id: params.id ?? "mousepad",
      name: "mousepad",
      draw,
      stands: true,
      parts: [boxPart("pad", padWidth, padThickness, padDepth, "#25282d")],
      sites: [
        {
          id: "padSurface",
          kind: "surface",
          direction: "normal",
          at: {
            part: "pad",
            align: { y: "max" },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          width: padWidth,
          depth: padDepth,
        },
      ],
      physics: { mass, material: "composite", acoustic: "plastic" },
    };
  const half = mul(0.5, height);
  const buttonWidth = mul(0.36, width);
  const buttonDepth = mul(0.4, length);
  const buttonZ = mul(0.22, length);
  const buttonSide = mul(0.2, width);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "mouse",
    name: "computer mouse",
    draw,
    stands: true,
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ<Dimension>(width, length, 0),
            chamferedXZ<Dimension>(width, length, half),
            chamferedXZ<Dimension>(mul(0.8, width), mul(0.7, length), height),
          ],
        },
        color: "#2c2f33",
      },
      boxPart("leftButtonPlate", buttonWidth, mul(0.15, height), buttonDepth, "#44484f"),
      boxPart("rightButtonPlate", buttonWidth, mul(0.15, height), buttonDepth, "#44484f"),
      {
        id: "wheelRim",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: mul(-0.5, wheelWidth), outer: wheelRadius },
            { y: mul(0.5, wheelWidth), outer: wheelRadius },
          ],
        },
        color: "#8a8f96",
      },
    ],
    connections: [
      placeAt("leftButtonPlate", { x: buttonSide, y: height, z: buttonZ }, { y: "min" }),
      placeAt(
        "rightButtonPlate",
        { x: sub(0, buttonSide), y: height, z: buttonZ },
        { y: "min" },
      ),
      placeAt("wheelRim", { y: height, z: buttonZ }, undefined, { z: 90 }),
    ],
    joints: [
      ...(["left", "right"] as const).map((side) => ({
        id: `${side}Button` as const,
        kind: "button" as const,
        at: {
          part: `${side}ButtonPlate`,
          align: { y: "max" as const },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: clickTravel,
        carries: [`${side}ButtonPlate`],
        rides: null,
      })),
      {
        id: "scrollWheel",
        kind: "crank",
        at: {
          part: "wheelRim",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          axes: "model",
        },
        radius: wheelRadius,
        carries: ["wheelRim"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "bodyGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          align: { y: "max" },
          offset: { z: mul(-0.1, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: mul(0.5, length),
      },
      {
        id: "palmRest",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "max" },
          offset: { z: mul(-0.2, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.6, width),
        depth: mul(0.3, length),
      },
      {
        id: "baseSlide",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
