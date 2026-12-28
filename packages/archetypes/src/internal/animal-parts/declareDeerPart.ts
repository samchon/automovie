import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { DEER_ANTLER_FORM } from "../quadruped-anatomy/DEER_ANTLER_FORM";
import { DEER_COLORS } from "../quadruped-anatomy/DEER_COLORS";
import { DEER_SPECIES } from "../quadruped-anatomy/DEER_SPECIES";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import { declareSpeciesPart } from "./declareSpeciesPart";
import { pointAgainst } from "./pointAgainst";
import { tintedFitting } from "./tintedFitting";

type Measure = IStandingBodies.Measure;
type Point = IStandingBodies.Point;

/** A sika of one measured sex, the stag with antlers unless its author states otherwise. */
export function declareDeerPart(
  params: AutoMovieArchetypeDeer.IPartParams = {},
): IAutoMoviePartAssembly {
  const { cohort = "boso-adult-male", antlers = cohort === "boso-adult-male", lead } = params;
  const { bareMass, ...row } = DEER_SPECIES.cohorts[cohort];
  return declareSpeciesPart({
    row,
    joints: DEER_SPECIES.joints,
    params,
    massKg: bareMass!,
    material: "skin",
    footMaterial: "hoof",
    own: ({ scale }) => ({
      fittings: (figure) => [
        ...(antlers
          ? [
              tintedFitting(
                declareAntlers(figure, scale, params.antlerForm),
                params.colors?.antlers ?? DEER_COLORS.antlers,
              ),
            ]
          : []),
        ...(lead !== undefined ? [declareCollarFitting(figure, lead)] : []),
      ],
    }),
  });
}

/**
 * A straight beam on each side from the skull to half the tip-to-tip width, with evenly
 * spread tines that lean forward. The stock sizes grow with the animal.
 */
function declareAntlers(
  { head }: IQuadrupedFigure,
  scale: Measure,
  form: AutoMovieArchetypeDeer.IPartParams["antlerForm"],
): IQuadrupedFitting {
  const stock = DEER_ANTLER_FORM;
  const { rootLean, tines, tineLength, tineRadius, tineLean } = { ...stock, ...form };
  const size = (key: keyof AutoMovieArchetypeDeer.IAntlers): Measure =>
    form?.[key] ?? M.times(stock[key], scale);
  const [curve, tipWidth] = [size("curve"), size("tipWidth")];
  const radius: Measure = M.times(1 / 4, M.plus(size("baseLong"), size("baseShort")));

  // Each beam is rooted its own radius inside the skull.
  const deep: Measure = M.less(head.radius, radius);
  const root: readonly [Measure, Measure] = [
    M.times(deep, M.sine(rootLean)),
    M.times(deep, M.cosine(rootLean)),
  ];
  const aside: Measure = M.less(M.times(0.5, tipWidth), root[0]);
  const rise: Measure = M.root(M.less(M.times(curve, curve), M.times(aside, aside)));
  const bar = (from: Point, to: Point, thick: Measure): IStandingBodies.Solid => ({
    ...strutBetween(pointAgainst(head.lean, from), pointAgainst(head.lean, to), thick),
    material: "hoof",
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.bone },
  });
  const on = (sign: 1 | -1, share: number): Point => [
    M.times(sign, M.plus(root[0], M.times(share, aside))),
    M.plus(root[1], M.times(share, rise)),
    0,
  ];
  return {
    on: {
      head: {
        solids: Object.fromEntries(
          ([["leftAntler", 1], ["rightAntler", -1]] as const).flatMap(
            ([name, sign]): [string, IStandingBodies.Solid][] => [
              [name, bar(on(sign, 0), on(sign, 1), radius)],
              ...Array.from({ length: tines }, (_, k): [string, IStandingBodies.Solid] => {
                const [x, y, z] = on(sign, (k + 1) / (tines + 1));
                const reach: Measure = M.times(tineLength, curve);
                return [
                  `${name}Tine${k + 1}`,
                  bar(
                    [x, y, z],
                    [
                      x,
                      M.plus(y, M.times(reach, M.cosine(tineLean))),
                      M.plus(z, M.times(reach, M.sine(tineLean))),
                    ],
                    M.times(tineRadius, radius),
                  ),
                ];
              }),
            ],
          ),
        ),
      },
    },
  };
}
