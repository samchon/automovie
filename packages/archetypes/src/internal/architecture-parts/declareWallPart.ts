import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { easedForm } from "../detail-forms/easedForm";
import { slabForm } from "../detail-forms/slabForm";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { WALL_FORMS } from "../mounted-fixtures/WALL_FORMS";
import { WALL_MASONRY_MODULE } from "../mounted-fixtures/WALL_MASONRY_MODULE";
import { WALL_UNITS } from "../mounted-fixtures/WALL_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { facing } from "../part-templates/mechanism/facing";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeWall.Dimension;

/** What a chipped corner takes from each end of a masonry block's edges. */
const CHIP: number = 0.06;

/** Formed concrete slab with a shallow coping reveal while preserving full top thickness. */
const COPING_REVEAL = slabForm(
  "y",
  [
    [-1, -0.96],
    [-0.994, -1],
    [0.994, -1],
    [1, -0.96],
    [1, 0.96],
    [0.994, 1],
    [-0.994, 1],
    [-1, 0.96],
  ],
  [
    [0, 1, 1],
    [0.89, 1, 1],
    [0.898, 0.96, 0.996],
    [0.917, 0.96, 0.996],
    [0.925, 1, 1],
    [1, 1, 1],
  ],
);

/** Parameters for declaring a full or low wall (intact or coursed masonry) as a reusable part. */
export interface IDeclareWallPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Named wall kind (`"full"` or `"low"`). Ignored when `form` is provided. Default `"full"`. */
  readonly kind?: AutoMovieArchetypeWall.Kind;

  /** Custom wall traits overriding `kind`. */
  readonly form?: AutoMovieArchetypeWall.IForm;

  /** Optional masonry breach zone; lays the wall in half-bond blocks with chipped corners in high detail. */
  readonly breach?: AutoMovieArchetypeWall.IBreach;

  /** Color overrides for the wall surface. */
  readonly colors?: Readonly<Partial<Record<"wall", string>>>;
}

/**
 * Declare a full-height or low wall standing on `Y = 0` with `face`, `top`
 * and optional `seat` sites, coping reveal in high detail (or half-bond chipped
 * masonry blocks when `breach` is declared).
 */
export function declareWallPart(
  params: IDeclareWallPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeWall.Kind = params.kind ?? "full";
  const form: AutoMovieArchetypeWall.IForm = params.form ?? WALL_FORMS[kind];
  const color: string = params.colors?.wall ?? FIXTURE_COLORS.wall.wall;
  const ref = kind === "low"
    ? { height: 0.8, length: 2, thickness: 0.3, mass: 600 }
    : { height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250 };
  const breach = params.breach;

  const measure = {
    minimum: 0,
    maximum: null,
    open: "minimum" as const,
    unit: "m" as const,
    source: "Measure the finished wall in metres.",
  };

  const units: Partial<Record<Dimension, typeof WALL_UNITS[Dimension]>> = {
    height: WALL_UNITS.height,
    length: WALL_UNITS.length,
    thickness: WALL_UNITS.thickness,
    mass: WALL_UNITS.mass,
    ...(breach !== undefined || params.fractureEnergy !== undefined
      ? { fractureEnergy: WALL_UNITS.fractureEnergy }
      : {}),
  };

  const assembled = declareDrawnPart<Dimension>(
    {
      family: "wall",
      units: units as Readonly<Record<Dimension, typeof WALL_UNITS[Dimension]>>,
      limits: {
        height: measure,
        length: measure,
        thickness: measure,
        mass: { ...measure, unit: "kg", source: "Weigh the intact wall." },
        ...(breach !== undefined || params.fractureEnergy !== undefined
          ? {
              fractureEnergy: {
                ...measure,
                unit: "J",
                source: "Calibrated impact threshold for the selected breach.",
              },
            }
          : {}),
      },
    },
    {
      height: params.height ?? ref.height,
      length: params.length ?? ref.length,
      thickness: params.thickness ?? ref.thickness,
      mass: params.mass ?? ref.mass,
      ...(breach !== undefined || params.fractureEnergy !== undefined
        ? { fractureEnergy: params.fractureEnergy ?? 1500 }
        : {}),
    },
    ({ height, length, thickness, mass }) => {
      const halfH = M.times(0.5, height);
      const front = M.times(0.5, thickness);
      const solids: Record<string, IStandingBodies.Solid> = {};

      if (breach === undefined) {
        solids["wall"] = {
          shape: { type: "box", width: length, height, depth: thickness },
          at: [0, halfH, 0],
          material: "concrete",
          color,
          roughness: 0.8,
          share: 1,
          drawing: COPING_REVEAL,
        };
      } else {
        const lenNum: number = typeof params.length === "number" ? params.length : ref.length;
        const hgtNum: number = typeof params.height === "number" ? params.height : ref.height;
        const block = breach.block ?? WALL_MASONRY_MODULE;
        const rows: number = Math.max(1, Math.ceil(hgtNum / block.height));
        const halfLen: number = lenNum / 2;
        let idx = 0;
        for (let r = 0; r < rows; r += 1) {
          const y0 = r * block.height;
          const y1 = Math.min(hgtNum, (r + 1) * block.height);
          const bh = y1 - y0;
          if (bh <= 1e-6) continue;
          const shift = r % 2 === 1 ? -0.5 * block.length : 0;
          const startCol = Math.floor((-halfLen - shift) / block.length);
          const endCol = Math.ceil((halfLen - shift) / block.length);
          for (let c = startCol; c < endCol; c += 1) {
            const x0 = Math.max(-halfLen, shift + c * block.length);
            const x1 = Math.min(halfLen, shift + (c + 1) * block.length);
            const bw = x1 - x0;
            if (bw <= 1e-6) continue;
            idx += 1;
            solids[`block-${idx}`] = {
              shape: { type: "box", width: bw, height: bh, depth: thickness },
              at: [(x0 + x1) / 2, (y0 + y1) / 2, 0],
              material: "concrete",
              color,
              roughness: 0.8,
              share: bw * bh,
              drawing: easedForm(CHIP),
            };
          }
        }
      }

      const sites: Record<string, IStandingBodies.ISite> = {
        face: padSite([length, height], [0, halfH, front], facing("+z", "+x")),
        top: edgeSite(length, [0, height, front]),
        ...(form.seat
          ? {
              seat: {
                at: [0, height, front],
                surface: {
                  type: "rectangle",
                  width: length,
                  depth: thickness,
                  frame: {
                    position: { x: 0, y: 0, z: M.times(-0.5, thickness) },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
                width: length,
                depth: thickness,
              },
            }
          : {}),
      };

      return declareStandingBodies({
        base: "wall",
        totalKg: mass,
        bodies: {
          wall: {
            solids,
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites,
          },
        },
      });
    },
  );

  return assembled;
}
