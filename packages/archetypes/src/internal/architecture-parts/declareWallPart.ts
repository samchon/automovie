import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { slabForm } from "../detail-forms/slabForm";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { WALL_FORMS } from "../mounted-fixtures/WALL_FORMS";
import { WALL_MASONRY_MODULE } from "../mounted-fixtures/WALL_MASONRY_MODULE";
import { WALL_UNITS } from "../mounted-fixtures/WALL_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import type { IDeclareWallPartParams } from "./IDeclareWallPartParams";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeWall.Dimension | "blockLength" | "blockHeight";

function rectangle(left: PartMeasure, bottom: PartMeasure, right: PartMeasure, top: PartMeasure) {
  return [
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ];
}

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
  const block = breach?.block ?? WALL_MASONRY_MODULE;

  const measure = {
    minimum: 0,
    maximum: null,
    open: "minimum" as const,
    unit: "m" as const,
    source: "Measure the finished wall in metres.",
  };

  const units: Partial<Record<Dimension, typeof WALL_UNITS[AutoMovieArchetypeWall.Dimension]>> = {
    height: WALL_UNITS.height,
    length: WALL_UNITS.length,
    thickness: WALL_UNITS.thickness,
    mass: WALL_UNITS.mass,
    ...(breach ? { blockLength: "m", blockHeight: "m" } as const : {}),
    ...(breach !== undefined || params.fractureEnergy !== undefined
      ? { fractureEnergy: WALL_UNITS.fractureEnergy }
      : {}),
  };

  const assembled = declareDrawnPart<Dimension>(
    {
      family: "wall",
      units: units as Readonly<Record<Dimension, typeof WALL_UNITS[AutoMovieArchetypeWall.Dimension]>>,
      limits: {
        height: measure,
        length: measure,
        thickness: measure,
        ...(breach ? { blockLength: measure, blockHeight: measure } : {}),
        mass: { ...measure, unit: "kg", source: "Weigh the intact wall." },
        ...(breach !== undefined || params.fractureEnergy !== undefined
          ? {
              fractureEnergy: {
                ...measure,
                unit: "J",
                required: true as const,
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
      ...(breach ? { blockLength: block.length, blockHeight: block.height } : {}),
      ...(params.fractureEnergy !== undefined
        ? { fractureEnergy: params.fractureEnergy }
        : {}),
    },
    ({ height, length, thickness, mass, blockLength, blockHeight }) => {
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
        // The first course starts at the left edge. Clipping and centre tests
        // use the wall's own coordinates, after its enclosing draw is bound.
        const left = M.times(-0.5, length);
        const right = M.times(0.5, length);
        const halfWidth = breach.width / 2;
        solids["masonry"] = {
          shape: {
            type: "pattern",
            element: {
              type: "extrusion",
              outer: rectangle(left, 0, M.plus(left, blockLength), blockHeight),
              depth: thickness,
            },
            rule: {
              type: "lattice",
              step: { x: blockLength, y: 0, z: 0 },
              row: { x: 0, y: blockHeight, z: 0 },
              shifts: [0, -0.5],
              fill: { outline: rectangle(left, 0, right, height) },
              loose: [rectangle(
                breach.centre - halfWidth, breach.bottom,
                breach.centre + halfWidth, breach.bottom + breach.height,
              )],
            },
          },
          at: [0, 0, 0],
          material: "concrete",
          color,
          roughness: 0.8,
          share: 1,
          drawing: { type: "truncate", share: CHIP },
        };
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

  // A fragment and its threshold belong to the whole root. The draw is
  // carried by the single child use, which publishes the loose lattice cells.
  return {
    ...assembled,
    ...(breach ? { fragments: [{ id: "block", uses: ["drawn"], each: "loose" as const }] } : {}),
    ...(params.fractureEnergy !== undefined
      ? { flight: { outcome: { fracture: params.fractureEnergy } } }
      : {}),
  };
}
