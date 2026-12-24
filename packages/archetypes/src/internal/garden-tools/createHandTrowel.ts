import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_COLORS } from "./GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

/**
 * A hand trowel lying along `+Z`: an octagonal handle from the origin, a round
 * neck and a trough blade that narrows to its tip on the ground.
 *
 * The neck starts one diameter inside the handle and ends as far inside the
 * scoop, its underside on the scoop's inner face.
 */
export function createHandTrowel(
  params: AutoMovieArchetypeGardenTool.IHandTrowelParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, form: given, colors, ...fixed } = params;
  const form = { ...GARDEN_TOOLS_FORMS.handTrowel, ...given };
  const color = { ...GARDEN_TOOLS_COLORS.handTrowel, ...colors };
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
  const handleRadius = mul(0.5, handleDiameter);
  const neckRadius = mul(0.5, neckDiameter);
  /** The corner cut that leaves a square bar a regular octagon. */
  const handleCut = difference(handleDiameter, { dimension: "handleSide" });
  /** The trough across the scoop at each station, raised by `lift`. */
  const trough = (lift: Value): readonly (readonly Point[])[] =>
    form.scoop.map(({ along, size }) =>
      form.trough.map(
        ({ across, up }): Point => ({
          x: mul(across * size, bladeWidth),
          y: add(mul(up * size, bladeDepth), lift),
          z: add(bladeStart, mul(along, bladeLength)),
        }),
      ),
    );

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
    relations: [
      { type: "above", things: ["handle", "neck", "blade"] },
      { type: "apart", things: ["handle"], from: ["blade"] },
    ],
    parts: [
      {
        id: "handle",
        shape: {
          type: "loft",
          outer: form.handle.map(({ along, size }) =>
            chamferedSection<Dimension>(
              "xy",
              mul(along, handleLength),
              mul(size, handleRadius),
              mul(size, handleRadius),
              mul(size, handleCut),
              { x: 0, other: handleRadius },
            ),
          ),
        },
        color: color.handle,
      },
      {
        id: "neck",
        shape: {
          type: "strut",
          radius: neckRadius,
          from: {
            part: null,
            offset: {
              y: handleRadius,
              z: difference(handleLength, neckDiameter),
            },
          },
          to: {
            part: null,
            offset: {
              y: add(thickness, neckRadius),
              z: add(bladeStart, neckDiameter),
            },
          },
        },
        color: color.neck,
        density: form.steelDensity,
      },
      {
        id: "blade",
        shape: { type: "loft", outer: trough(0), inner: trough(thickness) },
        color: color.blade,
        density: form.steelDensity,
      },
    ],
    sites: touching([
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
    ]),
    stands: true,
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}
