import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { leaningFrame } from "../part-templates/leaningFrame";
import { roundRod } from "../part-templates/roundRod";
import { SHRUB_BANDS } from "../plant-geometry/SHRUB_BANDS";
import { SHRUB_COLORS } from "../plant-geometry/SHRUB_COLORS";
import { SHRUB_PROPORTIONS } from "../plant-geometry/SHRUB_PROPORTIONS";
import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";

/** Height and radius of an ellipsoid's rings from its foot to its top, in its half sizes. */
const RINGS: readonly (readonly [height: number, radius: number])[] = [
  [-1, 0],
  [-Math.sqrt(0.75), 0.5],
  [-0.5, Math.sqrt(0.75)],
  [0, 1],
  [0.5, Math.sqrt(0.75)],
  [Math.sqrt(0.75), 0.5],
  [1, 0],
];

/**
 * Stems round the root, each on its own ground hinge with its sector of the crown.
 *
 * One web follows the stems across the boundaries of their physical sectors.
 */
export function declareShrubPart(
  input: AutoMovieArchetypeShrub.IPartParams = {},
): IAutoMoviePartAssembly {
  const { stems: stated, crownBase, stemFoot, stemHeart, stemRadius } = {
    ...SHRUB_PROPORTIONS,
    ...input.form,
  };
  const stems: number = builtCount(stated, 1);
  const colors = { ...SHRUB_COLORS, ...input.colors };
  const height = input.height ?? bandMiddle(SHRUB_BANDS.height);
  const width = input.width ?? bandMiddle(SHRUB_BANDS.width);
  const across = scaled(0.5, width);
  const middle = scaled(0.5 * (1 + crownBase), height);
  const half = scaled(0.5 * (1 - crownBase), height);
  const foot = scaled(stemFoot, across);
  const run = difference(scaled(stemHeart, across), foot);
  const stem: IStandingBodies.Measure = {
    function: "sqrt",
    of: sum(
      { operator: "*", left: middle, right: middle },
      { operator: "*", left: run, right: run },
    ),
  };
  const lean: IStandingBodies.Measure = {
    function: "atan",
    of: quotient(run, middle),
  };
  // Half the turn that one stem's sector takes, degrees.
  const share: number = 180 / stems;

  const bodies: Record<string, IStandingBodies.IBody> = { ground: {} };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (let k: number = 0; k < stems; ++k) {
    const bearing: number = share * (2 * k + 1);
    const at: IStandingBodies.Point = bearingPoint(bearing, foot, 0);
    // The web spans the moving sectors. Leaf clusters give each stem a
    // visible volume even in the rigid rest drawing, which omits webs.
    const foliage: Record<string, IStandingBodies.Solid> = {};
    const lobe = (at: IStandingBodies.Point, wide: number, tall: number): IStandingBodies.Solid => ({
      at, material: "plant", color: colors.crown, weight: { type: "drawing" },
      shape: {
        type: "ellipsoid", latitudes: 8, longitudes: 16,
        radii: { x: scaled(wide, across), y: scaled(tall, half), z: scaled(wide, across) },
      },
    });
    for (let j = 0; j < 4; ++j)
      if (Math.floor(j * stems / 4) === k)
        foliage[`side${j}`] = lobe(bearingPoint(90 * j, scaled(0.44, across), middle), 0.56, 0.76);
    foliage.top = lobe(bearingPoint(bearing, scaled(0.16, across),
      sum(middle, scaled(0.36, half))), 0.46, 0.64);
    bodies[`stem${k}`] = {
      solids: {
        ...foliage,
        stem: {
          shape: roundRod(stem, scaled(stemRadius, width)),
          at,
          turn: leaningFrame(bearing, lean),
          material: input.material ?? "wood",
          color: colors.stem,
          share: 1,
          drawing: k === 0 ? (input.drawing ?? ROUND_DRESSES.bar) : ROUND_DRESSES.bar,
        },
        crown: {
          shape: {
            type: "tube",
            stations: RINGS.map(([level, radius]) => ({
              y: scaled(level, half),
              outer: scaled(radius, across),
            })),
            // An arc counts from `+X` toward `+Z`, a bearing the other way from `+Z`.
            ...(stems > 1
              ? {
                  arc: {
                    from: 90 - bearing - share,
                    to: 90 - bearing + share,
                  },
                }
              : {}),
          },
          at: [0, middle, 0],
          material: "plant",
          color: colors.crown,
          opacity: 0,
          share: 2,
        },
      },
      ports: {
        [`stem${k}Heart`]: {
          at: bearingPoint(bearing, scaled(stemHeart, across), middle),
        },
      },
    };
    joints[`stem${k}`] = {
      type: "hinge",
      parent: "ground",
      child: `stem${k}`,
      at,
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [-90, 90],
    };
  }
  // Each stem carries the meridians of its sector. Neighbouring sectors share a strip.
  const meridians = 4;
  const lines = Array.from({ length: meridians * stems }, (_, index) => {
    const angle = (index + 0.5) * 360 / (meridians * stems);
    const on = `stem${Math.floor(index / meridians)}`;
    return RINGS.map(([y, radial]) => ({
      on,
      at: bearingPoint(angle, scaled(radial, across), sum(middle, scaled(y, half))),
    }));
  });
  return declareStandingBodies({
    ...(stems === 0 ? {} : { webs: {
      crown: { lines, closed: true, smooth: true, material: "plant", color: colors.crown },
    } }),
    counts: {
      stems: { count: stated, least: 1, reason: "A stem carries the crown." },
    },
    base: "ground",
    bodies,
    joints,
    ...(stems === 0 ? {} : { totalKg: input.massKg ?? bandMiddle(SHRUB_BANDS.mass) }),
  });
}
