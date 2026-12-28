import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeJerseyBarrier as JerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = JerseyBarrier.Dimension | "lowerRun" | "mass";
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  curb: "m",
  height: "m",
  length: "m",
  lowerAngle: "degrees",
  lowerFace: "m",
  lowerRun: "m",
  massPerMetre: "kg/m",
  mass: "kg",
  top: "m",
  width: "m",
};

/** Declare a concrete Jersey barrier as a reusable part. */
export function declareJerseyBarrierPart(
  params: JerseyBarrier.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors: chosen, ...stated } = params;
  const color: string = chosen?.block ?? STREET_COLORS.jerseyBarrier.block;
  return declareDrawnPart<Dimension>(
    {
      family: "jerseyBarrier",
      units: UNITS,
      bands: OBSTACLE_BANDS.jerseyBarrier,
      limits: {
        lowerAngle: {
          unit: "degrees",
          minimum: 0,
          maximum: 90,
          open: "minimum",
          source: "The lower face rises from the ground and does not lean out.",
        },
      },
      laws: {
        lowerRun: {
          operator: "/",
          left: quantity<Dimension>("lowerFace"),
          right: { function: "tan", of: quantity<Dimension>("lowerAngle") },
        },
        mass: {
          operator: "*",
          left: quantity<Dimension>("length"),
          right: quantity<Dimension>("massPerMetre"),
        },
      },
      constraints: [
        {
          terms: { height: 1, curb: -1, lowerFace: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The barrier's upper faces rise from its lower ones.",
        },
        {
          terms: { width: 1, lowerRun: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The barrier's lower faces end before they meet.",
        },
      ],
    },
    stated,
    ({ length, height, width, top, curb, lowerFace, lowerRun, mass }) => {
      const halfWidth: Measure = M.times(0.5, width);
      const kneeY: Measure = M.plus(curb, lowerFace);
      const kneeMinZ: Measure = lowerRun;
      const kneeMaxZ: Measure = M.less(width, lowerRun);
      const crownMinZ: Measure = M.less(halfWidth, M.times(0.5, top));
      const crownMaxZ: Measure = M.plus(halfWidth, M.times(0.5, top));
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              curb: {
                shape: { type: "box", width: length, height: curb, depth: width },
                at: [0, M.times(0.5, curb), halfWidth],
                material: "concrete",
                color,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.kerb, "curb"),
              },
              lower: {
                shape: {
                  type: "loft",
                  outer: [
                    levelRect(curb, length, 0, width),
                    levelRect(kneeY, length, kneeMinZ, kneeMaxZ),
                  ],
                },
                material: "concrete",
                color,
                weight: { type: "allocated" },
              },
              upper: {
                shape: {
                  type: "loft",
                  outer: [
                    levelRect(kneeY, length, kneeMinZ, kneeMaxZ),
                    levelRect(height, length, crownMinZ, crownMaxZ),
                  ],
                },
                material: "concrete",
                color,
                weight: { type: "allocated" },
              },
            },
            sites: {
              top: padSite([length, top], [0, height, halfWidth], facing("+y")),
              edge: edgeSite(length, [0, height, crownMaxZ], facing("+y", "+x")),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}

/** A horizontal rectangular section centered on `x = 0` from `zMin` to `zMax`. */
function levelRect(
  y: Measure,
  length: Measure,
  zMin: Measure,
  zMax: Measure,
): readonly IAutoMovieModelDeclaration.IBind<{ readonly x: number; readonly y: number; readonly z: number }, string>[] {
  const half: Measure = M.times(0.5, length);
  const other: Measure = M.times(-0.5, length);
  return [
    { x: other, y, z: zMin },
    { x: half, y, z: zMin },
    { x: half, y, z: zMax },
    { x: other, y, z: zMax },
  ];
}
