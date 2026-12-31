import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { DEER_ANTLER_FORM } from "../quadruped-anatomy/DEER_ANTLER_FORM";
import { DEER_COLORS } from "../quadruped-anatomy/DEER_COLORS";
import { DEER_SPECIES } from "../quadruped-anatomy/DEER_SPECIES";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import { declareSpeciesPart } from "./declareSpeciesPart";
import { unregisteredAnimalPart } from "./unregisteredAnimalPart";
import { tintedFitting } from "./tintedFitting";
import { turnAgainst } from "./turnAgainst";

type Measure = IStandingBodies.Measure;
type Point = IStandingBodies.Point;

/** A sika of one measured sex, the stag with antlers unless its author states otherwise. */
export function declareDeerPart(
  params: AutoMovieArchetypeDeer.IPartParams = {},
): IAutoMoviePartAssembly {
  const { cohort = "boso-adult-male", antlers = cohort === "boso-adult-male", lead } = params;
  if (!Object.keys(DEER_SPECIES.cohorts).includes(cohort))
    return unregisteredAnimalPart(DEER_SPECIES.family, "cohort", cohort, Object.keys(DEER_SPECIES.cohorts));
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
  { head, fittings }: IQuadrupedFigure,
  scale: Measure,
  form: AutoMovieArchetypeDeer.IPartParams["antlerForm"],
): IQuadrupedFitting {
  const stock = DEER_ANTLER_FORM;
  const { rootLean, tines, tineLength, tineRadius, tineLean } = { ...stock, ...form };
  const size = (key: keyof AutoMovieArchetypeDeer.IAntlers): Measure =>
    form?.[key] ?? MEASURE.times(stock[key], scale);
  const [curve, tipWidth] = [size("curve"), size("tipWidth")];
  const radius: Measure = MEASURE.times(0.25, MEASURE.plus(size("baseLong"), size("baseShort")));

  // Each beam is rooted its own radius inside the skull.
  const bindings = {
    tines, rootLean, tineLean,
    rootDepth: MEASURE.less(head.radius, radius),
    beam: curve,
    halfSpan: MEASURE.times(0.5, tipWidth),
    tineLength: MEASURE.times(tineLength, curve),
  };
  fittings.push({
    bindings,
    draw: {
      family: "antlers",
      units: {
        tines: "", beam: "m", halfSpan: "m", rootDepth: "m", rootLean: "degrees",
        rootSide: "m", rootHeight: "m", beamRun: "m", beamRise: "m",
        tineLength: "m", tineLean: "degrees", tineUp: "m", tineAhead: "m",
      },
      limits: { tines: countLimit(0, "Whole branches on each antler.", MOST_COPIES) },
      laws: {
        rootSide: { type: "projection", length: "rootDepth", angle: "rootLean", axis: "across" },
        rootHeight: { type: "projection", length: "rootDepth", angle: "rootLean", axis: "along" },
        beamRun: { operator: "-", left: { dimension: "halfSpan" }, right: { dimension: "rootSide" } },
        beamRise: { type: "offset", distance: "beam", perpendicular: "beamRun", sense: "positive" },
        tineUp: { type: "projection", length: "tineLength", angle: "tineLean", axis: "along" },
        tineAhead: { type: "projection", length: "tineLength", angle: "tineLean", axis: "across" },
      },
    },
  });
  const bar = (from: Point, to: Point, thick: Measure): IStandingBodies.Solid => ({
    ...strutBetween(from, to, thick),
    material: "hoof",
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.bone },
  });
  const on = (sign: 1 | -1, share: Measure): Point => [
    MEASURE.times(sign, MEASURE.plus({ dimension: "rootSide" }, MEASURE.times(share, { dimension: "beamRun" }))),
    MEASURE.plus({ dimension: "rootHeight" }, MEASURE.times(share, { dimension: "beamRise" })),
    0,
  ];
  return {
    bones: {
      antlerRoots: {
        internal: true,
        parent: "head",
        turn: turnAgainst(head.lean),
        solids: {
          leftAntler: bar(on(1, 0), on(1, 1), radius),
          rightAntler: bar(on(-1, 0), on(-1, 1), radius),
        },
        solidGroups: [{
          count: { name: "tines", value: tines, least: 0, most: MOST_COPIES, reason: "Whole branches on each antler." },
          index: "tine", first: 1,
          solids: Object.fromEntries(
            ([["leftAntler", 1], ["rightAntler", -1]] as const).map(([name, sign]) => {
              const [x, y, z] = on(sign, MEASURE.over({ dimension: "{tine}" }, MEASURE.plus({ dimension: "tines" }, 1)));
              return [
                name + "Tine{tine}",
                bar(
                  [x, y, z],
                  [x, MEASURE.plus(y, { dimension: "tineUp" }), MEASURE.plus(z, { dimension: "tineAhead" })],
                  MEASURE.times(tineRadius, radius),
                ),
              ];
            }),
          ),
        }],
      },
    },
  };
}
