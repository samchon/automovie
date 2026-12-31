import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../../../templates/gym/AutoMovieArchetypeStilt";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { BALANCE_COLORS } from "../balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../balance-apparatus/BALANCE_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A foot platform on an upright pole that stands on its tip at the origin.
 *
 * A strap arches over the foot from edge to edge. A brace rises at `+X`, from the outer edge
 * of the platform to a cuff that is open in front. Leather and aluminium weigh what they do,
 * and the wood takes the rest.
 */
export function declareStiltPart({
  height = 0.65,
  width = 0.1,
  length = 0.27,
  poleDiameter = 0.05,
  platform = 0.03,
  strap = {},
  brace = {},
  massKg = 2.5,
  material = "wood",
  ...input
}: AutoMovieArchetypeStilt.IPartParams = {}): IAutoMoviePartAssembly {
  const colors = { ...BALANCE_COLORS.stilt, ...input.colors };
  const radius: Measure = MEASURE.times(0.5, poleDiameter);
  const half: Measure = MEASURE.times(0.5, width);
  const dress = (piece: string) => dressOf(BALANCE_DRESSES.stilt, piece);
  const solids: Record<string, IStandingBodies.Solid> = {
    pole: {
      shape: roundRod(MEASURE.less(height, platform), radius),
      material,
      color: colors.pole,
      weight: { type: "allocated" },
      drawing: dress("pole"),
    },
    platform: {
      shape: { type: "box", width, height: platform, depth: length },
      at: [0, MEASURE.less(height, MEASURE.times(0.5, platform)), 0],
      material,
      color: colors.platform,
      weight: { type: "allocated" },
      drawing: dress("platform"),
    },
  };
  const sites: Record<string, IStandingBodies.ISite> = {
    foot: {
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth: length },
    },
    tip: { turn: PART_FRAMES.Y_TO_NEG_Y, surface: { type: "round", radius } },
  };
  if (strap !== false) {
    const { width: broad = 0.04, rise = 0.09, thickness = 0.004 } = strap;
    // Arched strap keeps its curved extrusion without workedEdge.
    solids["strap"] = {
      shape: {
        type: "extrusion",
        depth: broad,
        outer: [
          { center: { x: 0, y: 0 }, radii: { x: half, y: MEASURE.plus(rise, thickness) }, from: 0, to: 180 },
          { center: { x: 0, y: 0 }, radii: { x: MEASURE.less(half, thickness), y: rise }, from: 180, to: 0 },
        ],
      },
      at: [0, height, 0],
      material: "leather",
      color: colors.strap,
      weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.leather },
    };
  }
  if (brace !== false) {
    const {
      height: up = 0.32,
      diameter = 0.014,
      cuff = 0.13,
      cuffHeight = 0.06,
      wall = 0.004,
      // An estimate.
      opening = 100,
    } = brace;
    const inner: Measure = MEASURE.times(0.5, cuff);
    const calf: Measure = MEASURE.plus(height, up);
    // Half the gap, which lies in front, a quarter turn from `+X`.
    const gap: Measure = MEASURE.times(0.5, opening);
    solids["brace"] = {
      // It ends in the wall of the cuff, on the outer side.
      ...strutBetween(
        [half, MEASURE.less(height, MEASURE.times(0.5, platform)), 0],
        [MEASURE.plus(inner, MEASURE.times(0.5, wall)), calf, 0],
        MEASURE.times(0.5, diameter),
      ),
      material: "aluminium",
      color: colors.brace,
      weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.aluminium },
      drawing: dress("brace"),
    };
    solids["cuff"] = {
      shape: {
        type: "tube",
        arc: { from: MEASURE.plus(90, gap), to: MEASURE.less(450, gap) },
        stations: [-0.5, 0.5].map((share) => ({
          y: MEASURE.times(share, cuffHeight),
          outer: MEASURE.plus(inner, wall),
          inner,
        })),
      },
      at: [0, calf, 0],
      material: "leather",
      color: colors.cuff,
      weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.leather },
      drawing: dress("cuff"),
    };
    sites["calf"] = {
      at: [0, calf, 0],
      surface: { type: "round", radius: inner, thickness: cuffHeight },
    };
  }
  return declareStandingBodies({
    base: "stilt",
    bodies: { stilt: { solids, sites } },
    totalKg: massKg,
  });
}
