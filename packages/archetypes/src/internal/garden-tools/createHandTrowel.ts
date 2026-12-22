import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

/** The scoop's tip as a share of its full width and depth. */
const TIP: number = 0.35;

/** The authored relative density of the steel blade and neck to the wooden handle. */
const STEEL_DENSITY: number = 11;

/**
 * A hand trowel lying along `+Z`: an octagonal wooden handle from the origin,
 * a round neck and a trough blade that narrows to its tip on the ground.
 */
export function createHandTrowel(
  params: AutoMovieArchetypeGardenTool.IHandTrowelParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = { dimension: "handleLength" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const neckLength = { dimension: "neckLength" } as const;
  const neckDiameter = { dimension: "neckDiameter" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const bladeDepth = { dimension: "bladeDepth" } as const;
  const thickness = { dimension: "bladeThickness" } as const;
  const mass = { dimension: "mass" } as const;

  const bladeStart = add(handleLength, neckLength);
  const bladeFull = add(bladeStart, mul(0.6, bladeLength));
  const bladeEnd = add(bladeStart, bladeLength);
  const handleRadius = mul(0.5, handleDiameter);
  /** The corner cut that leaves a square bar a regular octagon. */
  const handleCut = difference(handleDiameter, { dimension: "handleSide" });
  const handleSection = (scale: number, z: Value): readonly Point[] =>
    chamferedSection(
      "xy",
      z,
      mul(scale, handleRadius),
      mul(scale, handleRadius),
      mul(scale, handleCut),
      { x: 0, other: handleRadius },
    );
  /** The trough's five points, raised by the thickness for the inner face. */
  const trough = (
    scale: number,
    z: Value,
    lift: Value,
  ): readonly Point[] =>
    (
      [
        [-0.5, 1],
        [-0.25, 0.25],
        [0, 0],
        [0.25, 0.25],
        [0.5, 1],
      ] as const
    ).map(([across, up]): Point => ({
      x: mul(across * scale, bladeWidth),
      y: add(mul(up * scale, bladeDepth), lift),
      z,
    }));

  return {
    type: "model",
    location,
    id: id ?? "handTrowel",
    name: "hand trowel",
    draw: {
      family: "gardenTool",
      units: GARDEN_TOOLS_UNITS,
      seed,
      fixed,
      bands: GARDEN_TOOLS_BANDS.handTrowel,
      laws: {
        handleSide: {
          type: "inscribed-side",
          diameter: "handleDiameter",
          ratio: 1,
        },
      },
      choices: {
        kind: { value: "handTrowel", options: GARDEN_TOOLS_OPTIONS },
      },
    },
    parts: [
      {
        id: "handle",
        shape: {
          type: "loft",
          outer: [
            handleSection(0.85, 0),
            handleSection(1, mul(0.15, handleLength)),
            handleSection(0.85, handleLength),
          ],
        },
        color: "#9c6b3f",
      },
      {
        id: "neck",
        shape: {
          type: "strut",
          radius: mul(0.5, neckDiameter),
          from: {
            part: null,
            offset: { y: mul(0.5, handleDiameter), z: handleLength },
          },
          to: { part: null, offset: { y: thickness, z: bladeStart } },
        },
        color: "#b9bec4",
        density: STEEL_DENSITY,
      },
      {
        id: "blade",
        shape: {
          type: "loft",
          outer: [
            trough(1, bladeStart, 0),
            trough(1, bladeFull, 0),
            trough(TIP, bladeEnd, 0),
          ],
          inner: [
            trough(1, bladeStart, thickness),
            trough(1, bladeFull, thickness),
            trough(TIP, bladeEnd, thickness),
          ],
        },
        color: "#8f969c",
        density: STEEL_DENSITY,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "handle",
          align: { y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "scoopBlade",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "blade",
          align: { y: "min", z: "center" },
          offset: { y: thickness },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bladeWidth,
        depth: bladeLength,
      },
    ],
    stands: true,
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}
