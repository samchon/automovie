import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { QUADRUPED_RUMP_LEAN } from "../animal-parts/QUADRUPED_RUMP_LEAN";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { composedTurn } from "../part-templates/composedTurn";
import { jointedRods } from "../part-templates/jointedRods";
import { turnedFrame } from "../part-templates/turnedFrame";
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
  const outer: Measure = M.plus(radius, thickness);
  /** Degrees down the bend at which a run from the middle of the back ends. */
  const bent = (run: number): Measure =>
    M.least(90, M.times(180 / Math.PI, M.over(M.less(run, level), radius)));
  const [middle, end] = [bent(span / 4), bent(span / 2)];
  const sides = [["left", 1], ["right", -1]] as const;
  const shoulders: Measure = M.times(0.5, barrel.trunk);
  const wide: Measure = M.plus(barrel.across, strap);
  const chest: readonly Point[] = roundHalfEllipse(wide, M.plus(barrel.along, strap)).map(
    ([aside, out]) => [aside, figure.fore.height, M.plus(shoulders, out)],
  );
  return {
    on: {
      trunk: {
        solids: {
          ...Object.fromEntries(
            sides.map(([side, sign]): [string, IStandingBodies.IWeighed] => [
              `${side}PackPad`,
              {
                shape: {
                  type: "tube",
                  stations: [-0.5, 0.5].map((edge) => ({
                    y: edge * along,
                    outer,
                    inner: radius,
                  })),
                  arc: sign > 0
                    ? { from: -90, to: M.less(end, 90) }
                    : { from: M.less(270, end), to: 270 },
                },
                at: [M.times(sign, beside), height, saddle],
                turn: PART_FRAMES.Y_TO_POS_Z,
                material: "leather",
                weight: { type: "measured", kg: padMass },
              },
            ]),
          ),
          ...declareBarrelBand(figure, {
            name: "cinch",
            along: saddle,
            from: 90,
            to: 180,
            width: 2 * strap,
            thickness: 2 * strap,
          }),
          ...declareBarrelBand(figure, {
            name: "hipStrap",
            along: M.times(-0.5, barrel.trunk),
            from: 0,
            to: 90,
            width: 2 * strap,
            thickness: 2 * strap,
          }),
          ...jointedRods(
            "croup",
            [
              [0, M.plus(figure.back, strap), M.times(-0.5, barrel.trunk)],
              placeOnBack(figure, 0, strap, -along / 2),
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
                  [M.times(sign, wide), height, M.plus(saddle, along / 2)],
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
                  M.times(sign, M.plus(beside, M.times(outer, M.sine(middle)))),
                  M.plus(height, M.times(outer, M.cosine(middle))),
                  saddle,
                ],
                turn: composedTurn(
                  turnedFrame("z", M.times(-sign, middle)),
                  [0, -sign * Math.SQRT1_2, 0, Math.SQRT1_2],
                ),
                surface: { type: "rectangle", width: along, depth: span / 2 },
              },
            ]),
          ),
          tie: {
            at: placeOnBack(figure, 0, strap, -along / 2),
            surface: { type: "point" },
          },
        },
      },
      hindquarters: {
        solids: jointedRods(
          "packBreeching",
          roundHalfEllipse(wide, M.plus(barrel.rump, fit.pack.breeching + strap)).map(
            ([aside, out]) =>
              pointAgainst(QUADRUPED_RUMP_LEAN, [aside, 0, M.times(-1, out)]),
          ),
          strap,
          "leather",
        ),
      },
    },
  };
}
