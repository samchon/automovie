import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { touching } from "../contact-surfaces/touching";
import type { ITextilePanel } from "../yielding-parts/ITextilePanel";
import { sheetOf } from "../yielding-parts/sheetOf";
import { CLOTH_COLORS } from "./CLOTH_COLORS";
import { CLOTH_UNITS } from "./CLOTH_UNITS";
import { FLAG_COLORS } from "./FLAG_COLORS";

/** A loose cloth's corners, by the side along X and the end along Z. */
const CORNERS = [
  { id: "frontLeftCorner", x: "max", z: "max", out: 1 },
  { id: "frontRightCorner", x: "min", z: "max", out: -1 },
  { id: "backLeftCorner", x: "max", z: "min", out: 1 },
  { id: "backRightCorner", x: "min", z: "min", out: -1 },
] as const;

/**
 * A towel or a sheet flat on the floor, or a flag on its staff.
 *
 * A measured cloth is limp. A flag is fast to its staff along its hoist, and
 * nothing holds a towel or a sheet.
 */
export function createCloth(
  params: AutoMovieArchetypeCloth.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCloth.Affordance,
  AutoMovieArchetypeCloth.Dimension
> {
  const { location, id, model, name = model } = params;
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const arealMass = { dimension: "arealMass" } as const;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeCloth.Dimension> = {
    family: "cloth",
    units: CLOTH_UNITS,
    seed,
    fixed: {
      width: params.width,
      length: params.length,
      thickness: params.thickness,
      arealMass: params.arealMass,
      ...(params.model === "flag" ? {
        staffLength: params.staffLength,
        staffDiameter: params.staffDiameter,
        staffMass: params.staffMass,
      } : {}),
    },
    limits: {
      width: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Unstrained panel width." },
      length: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Unstrained panel length." },
      thickness: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured cloth thickness." },
      arealMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg/m2", source: "Mass per square metre of cloth." },
      ...(model === "flag" ? {
        staffLength: { required: true, minimum: "width", maximum: null, open: "minimum", unit: "m", source: "The grip needs clear staff below the hoist." },
        staffDiameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured staff diameter." },
        staffMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Bare staff mass." },
      } as const : {}),
    },
    choices: { model: { value: model, options: { towel: {}, sheet: {}, flag: {} } } },
  };
  if (params.model !== "flag") {
    const panel: ITextilePanel<AutoMovieArchetypeCloth.Dimension>["part"] = {
      id: "panel",
      shape: { type: "box", width, height: thickness, depth: length },
      color: params.color ?? CLOTH_COLORS[params.model],
      roughness: SURFACE_ROUGHNESS.wovenCloth,
      ...sheetOf(params.sheet, "z", [CORNERS[0].id]),
    };
    return {
      type: "model",
      location,
      id,
      name,
      draw,
      parts: [panel],
      connections: [
        {
          parent: { part: null },
          child: { part: "panel", align: { y: "min" } },
        },
      ],
      sites: touching(
        CORNERS.map(({ id: corner, x, z, out }) => ({
          id: corner,
          symmetry: "none" as const,
          at: {
            part: "panel",
            align: { x, y: "max" as const, z },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: out, y: 0, z: 0 } },
          },
          aperture: thickness,
        })),
      ),
      physics: {
        massPer: { squareMetre: arealMass, part: "panel", across: "y" },
        material: "fabric",
      },
    };
  }

  const colors = { ...FLAG_COLORS, ...params.colors };
  const staffLength = { dimension: "staffLength" } as const;
  const staffDiameter = { dimension: "staffDiameter" } as const;
  const clear = { operator: "-", left: staffLength, right: width } as const;
  const radius = { operator: "*", left: 0.5, right: staffDiameter } as const;
  const flagPanel: ITextilePanel<AutoMovieArchetypeCloth.Dimension>["part"] = {
    id: "panel",
    shape: { type: "box", width, height: thickness, depth: length },
    color: colors.cloth,
    roughness: SURFACE_ROUGHNESS.wovenCloth,
    massPer: { squareMetre: arealMass, across: "y" },
    ...sheetOf(params.sheet, "z", ["hoist"]),
  };
  return {
    type: "model",
    location,
    id,
    name,
    draw,
    parts: [
      {
        id: "staff",
        mass: { dimension: "staffMass" },
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: staffLength } },
        },
        color: colors.staff,
        roughness: SURFACE_ROUGHNESS.smoothWood,
      },
      flagPanel,
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: radius, y: staffLength },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        child: { part: "panel", align: { x: "max", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: { operator: "*", left: 0.5, right: clear } },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: staffDiameter,
        length: clear,
      },
      {
        id: "hoist",
        at: {
          part: "panel",
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: staffDiameter,
      },
    ]),
    physics: { material: "fabric" },
  };
}
