import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { splayedFrame } from "../part-templates/splayedFrame";
import { OX_COLORS } from "../quadruped-anatomy/OX_COLORS";
import { OX_EARS } from "../quadruped-anatomy/OX_EARS";
import { OX_HORNS } from "../quadruped-anatomy/OX_HORNS";
import { OX_LIMB_SEGMENTS } from "../quadruped-anatomy/OX_LIMB_SEGMENTS";
import { OX_PROFILE } from "../quadruped-anatomy/OX_PROFILE";
import { OX_SPECIES } from "../quadruped-anatomy/OX_SPECIES";
import { buildQuadrupedBodyProfile } from "../quadruped-anatomy/buildQuadrupedBodyProfile";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import { declarePackFrameFitting } from "../tack-parts/declarePackFrameFitting";
import { declareYokeFitting } from "../tack-parts/declareYokeFitting";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import { declareSpeciesPart } from "./declareSpeciesPart";
import { tintedFitting } from "./tintedFitting";
import { turnAgainst } from "./turnAgainst";

type Measure = IStandingBodies.Measure;

/** A working ox with the places a roper's loop closes on, its yoke, its pack and its lead. */
export function declareOxPart(
  params: AutoMovieArchetypeOx.IPartParams = {},
): IAutoMoviePartAssembly {
  const { rig = OX_LIMB_SEGMENTS, horns, ears, equipment, lead } = params;
  const { digit = OX_LIMB_SEGMENTS.digit } = rig;
  const colors = { ...OX_COLORS, ...params.colors };
  return declareSpeciesPart({
    row: {
      ...OX_SPECIES.cohorts["kathani-working-bullock"],
      body: buildQuadrupedBodyProfile({
        ...OX_PROFILE,
        measures: { ...OX_PROFILE.measures, neck: rig.neck },
        fore: [...rig.fore, digit],
        hind: [...rig.hind, digit],
      }),
    },
    joints: OX_SPECIES.joints,
    params,
    massKg: 300,
    material: "skin",
    footMaterial: "hoof",
    own: ({ scale }) => {
      // The stock horns and ears grow with the animal.
      const grown = (stock: Measure, own: Measure | undefined): Measure =>
        own ?? MEASURE.times(stock, scale);
      return {
        ears: ({ head }) => {
          const radius: Measure = grown(OX_EARS.radius, ears?.radius);
          return {
            // Rooted its radius inside the side of the skull, and straight out.
            root: [MEASURE.less(head.radius, radius), 0, 0],
            lean: 0,
            splay: 90,
            solid: {
              shape: roundRod(grown(OX_EARS.length, ears?.length), radius),
              color: colors.ears,
            },
          };
        },
        fittings: (figure) => [
          declareTargets(figure),
          ...(horns !== false
            ? [
                tintedFitting(
                  declareHorns(figure, {
                    ...OX_HORNS,
                    ...horns,
                    length: grown(OX_HORNS.length, horns?.length),
                    radius: grown(OX_HORNS.radius, horns?.radius),
                  }),
                  colors.horns,
                ),
              ]
            : []),
          ...(equipment?.yoke !== undefined
            ? [declareYokeFitting(figure, equipment.yoke, equipment.colors)]
            : []),
          ...(equipment?.pack !== undefined
            ? [declarePackFrameFitting(figure, equipment.pack, equipment.colors, 0)]
            : []),
          ...(lead !== undefined ? [declareCollarFitting(figure, lead)] : []),
        ],
      };
    },
  });
}

/** The poll and the middle between the hocks, each as wide as what a loop closes round. */
function declareTargets({ barrel, head, hind, track }: IQuadrupedFigure): IQuadrupedFitting {
  const [upper, lower] = hind.bars;
  return {
    on: {
      head: {
        sites: {
          poll: {
            turn: turnAgainst(head.lean),
            holds: {},
            surface: { type: "point" },
            width: MEASURE.times(2, head.radius),
          },
        },
      },
    },
    // The target stays with the trunk. Follow the two resting leg segments
    // in the median plane, independently of either leg's moving joints.
    bones: {
      hockLine: {
        parent: "trunk",
        internal: true,
        basis: {
          at: [0, hind.height, MEASURE.times(-0.5, barrel.trunk)],
          turn: { turns: [{ axis: "x", degrees: upper.lean }] },
        },
        at: [0, upper.length, 0],
        turn: { turns: [{ axis: "x", degrees: MEASURE.less(lower.lean, upper.lean) }] },
        sites: {
          hind: {
            at: [0, lower.length, 0],
            turn: turnAgainst(lower.lean),
            holds: {},
            surface: { type: "point" },
            width: MEASURE.times(2, track),
          },
        },
      },
    },
  };
}

/** A straight horn on each side of the poll, and the place between their bases. */
function declareHorns(
  { head }: IQuadrupedFigure,
  {
    length,
    radius,
    lean,
    apart,
    rise,
  }: Readonly<
    Pick<AutoMovieArchetypeOx.IHorns, "lean" | "apart" | "rise"> &
      Record<"length" | "radius", Measure>
  >,
): IQuadrupedFitting {
  const base = (sign: 1 | 0 | -1): IStandingBodies.Point =>
    [MEASURE.times(sign, MEASURE.times(apart, head.radius)), MEASURE.times(rise, head.radius), 0];
  return {
    bones: {
      hornRoots: {
        internal: true,
        parent: "head",
        turn: turnAgainst(head.lean),
        solids: Object.fromEntries(
          ([["leftHorn", 1], ["rightHorn", -1]] as const).map(
            ([name, sign]): [string, IStandingBodies.Solid] => [
              name,
              {
                shape: roundRod(length, radius),
                at: base(sign),
                turn: splayedFrame(0, MEASURE.times(-sign, lean)),
                material: "hoof",
                weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.bone },
              },
            ],
          ),
        ),
        sites: {
          horns: {
            at: base(0),
            holds: {},
            surface: { type: "point" },
            width: MEASURE.times(2, MEASURE.times(apart, head.radius)),
          },
        },
      },
    },
  };
}
