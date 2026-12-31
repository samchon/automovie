import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { QUADRUPED_RUMP_LEAN } from "../animal-parts/QUADRUPED_RUMP_LEAN";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { jointedRods } from "../part-templates/jointedRods";
import type { ITackBearer } from "./ITackBearer";
import { declareBarrelBand } from "./declareBarrelBand";
import { measureBarrelBend } from "./measureBarrelBend";
import { placeOnBack } from "./placeOnBack";
import { roundHalfEllipse } from "./roundHalfEllipse";

type Measure = IStandingBodies.Measure;
type Point = IStandingBodies.Point;

/**
 * A cargo saddle: a pad bent down each flank, the cinch under the barrel, the breast collar
 * and the breeching behind the buttocks.
 *
 * Each pad carries its side of the rigging, so the straps are drawn only. A pad that is longer
 * than the way to the flank ends there.
 */
export function declarePackSaddleFitting(
  { figure, fit }: ITackBearer,
  { along, across: span, thickness, padMass, strap }: AutoMovieArchetypeEquid.IPack,
): IQuadrupedFitting {
  const { barrel, saddle } = figure;
  const { beside, height, radius, level } = measureBarrelBend(figure);
  const outer: Measure = MEASURE.plus(radius, thickness);
  /** Degrees down the bend at which a run from the middle of the back ends. */
  const bent = (run: Measure): Measure =>
    MEASURE.least(90, MEASURE.times(MEASURE.over(180, Math.PI), MEASURE.over(MEASURE.less(run, level), radius)));
  const [middle, end] = [bent(MEASURE.times(0.25, span)), bent(MEASURE.times(0.5, span))] as const;
  const sides = [["left", 1], ["right", -1]] as const;
  const shoulders: Measure = MEASURE.times(0.5, barrel.trunk);
  const wide: Measure = MEASURE.plus(barrel.across, strap);
  const chest: readonly Point[] = roundHalfEllipse(wide, MEASURE.plus(barrel.along, strap)).map(
    ([aside, out]) => [aside, figure.fore.height, MEASURE.plus(shoulders, out)],
  );
  return {
    on: {
      trunk: {
        solidGroups: [
          ...declareBarrelBand(figure, {
            name: "cinch",
            along: saddle,
            course: "belly",
            width: MEASURE.times(2, strap),
            thickness: MEASURE.times(2, strap),
          }),
          ...declareBarrelBand(figure, {
            name: "packHipStrap",
            along: MEASURE.times(-0.5, barrel.trunk),
            course: "back",
            width: MEASURE.times(2, strap),
            thickness: MEASURE.times(2, strap),
          }),
        ],
        solids: {
          ...Object.fromEntries(
            sides.map(([side, sign]): [string, IStandingBodies.IWeighed] => [
              `${side}PackPad`,
              {
                shape: {
                  type: "tube",
                  stations: [-0.5, 0.5].map((edge) => ({
                    y: MEASURE.times(edge, along),
                    outer,
                    inner: radius,
                  })),
                  arc: sign > 0
                    ? { from: -90, to: MEASURE.less(end, 90) }
                    : { from: MEASURE.less(270, end), to: 270 },
                },
                at: [MEASURE.times(sign, beside), height, saddle],
                turn: PART_FRAMES.Y_TO_POS_Z,
                material: "leather",
                weight: { type: "measured", kg: padMass },
              },
            ]),
          ),
          ...jointedRods(
            "croup",
            [
              [0, MEASURE.plus(figure.back, strap), MEASURE.times(-0.5, barrel.trunk)],
              placeOnBack(figure, 0, strap, MEASURE.times(-0.5, along)),
            ],
            strap,
            "leather",
          ),
          ...jointedRods("breast", chest, strap, "leather"),
          ...Object.assign(
            {},
            ...sides.map(([side, sign]) =>
              jointedRods(
                `${side}Breast`,
                [
                  sign > 0 ? chest[0]! : chest[chest.length - 1]!,
                  [MEASURE.times(sign, wide), height, MEASURE.plus(saddle, MEASURE.times(0.5, along))],
                ],
                strap,
                "leather",
              ),
            ),
          ),
        },
        sites: {
          ...Object.fromEntries(
            sides.map(([side, sign]): [string, IStandingBodies.ISite] => [
              `${side}Load`,
              {
                at: [
                  MEASURE.times(sign, MEASURE.plus(beside, MEASURE.times(outer, MEASURE.sine(middle)))),
                  MEASURE.plus(height, MEASURE.times(outer, MEASURE.cosine(middle))),
                  saddle,
                ],
                turn: {
                  turns: [
                    { axis: "z", degrees: MEASURE.times(-sign, middle) },
                    { axis: "y", degrees: MEASURE.times(-sign, 90) },
                  ],
                },
                holds: {},
                surface: { type: "rectangle", width: along, depth: MEASURE.times(0.5, span) },
              },
            ]),
          ),
          tie: {
            at: placeOnBack(figure, 0, strap, MEASURE.times(-0.5, along)),
            holds: {},
            surface: { type: "point" },
          },
        },
      },
      hindquarters: {
        solids: jointedRods(
          "packBreeching",
          roundHalfEllipse(wide, MEASURE.plus(barrel.rump, fit.pack.breeching, strap)).map(
            ([aside, out]) =>
              pointAgainst(QUADRUPED_RUMP_LEAN, [aside, 0, MEASURE.times(-1, out)]),
          ),
          strap,
          "leather",
        ),
      },
    },
  };
}
