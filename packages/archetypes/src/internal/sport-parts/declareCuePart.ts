import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { CUE_BANDS } from "../sport-implements/CUE_BANDS";
import { CUE_BUTTS } from "../sport-implements/CUE_BUTTS";
import { CUE_REFERENCE } from "../sport-implements/CUE_REFERENCE";
import { CUE_SHAFTS } from "../sport-implements/CUE_SHAFTS";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A butt that narrows to the joint and a shaft that narrows from it to the tip, lying along
 * `X` with the joint over the origin and the tip toward `+X`.
 *
 * Either half stands alone, in the place it has in the whole, where the author takes the cue
 * apart. The butt takes what its author states of the weight beyond the maple of the shaft
 * and the metal; without a statement a lone half is maple.
 */
export function declareCuePart(
  input: AutoMovieArchetypeCue.IPartParams = {},
): IAutoMoviePartAssembly {
  const piece = input.piece ?? "whole";
  const colors = { ...SPORT_COLORS.cue, ...input.colors };
  const { length, buttLength, joint, collar, pin, taper, ferrule, leather } = {
    ...CUE_REFERENCE,
    ...input,
  };
  const butt: Measure = MEASURE.times(
    0.5,
    input.butt ?? CUE_BUTTS[input.buttSize ?? "standard"].butt,
  );
  const tip: Measure = MEASURE.times(0.5, input.tip ?? CUE_SHAFTS[input.shaft ?? "13mm"].tip);
  const neck: Measure = MEASURE.times(0.5, joint);
  const bolt: Measure = MEASURE.times(0.5, pin);
  /** Where the leather, the ferrule and the thin end of the shaft begin. */
  const leatherAt: Measure = MEASURE.less(MEASURE.less(length, buttLength), leather);
  const ferruleAt: Measure = MEASURE.less(leatherAt, ferrule);
  const thinAt: Measure = MEASURE.less(ferruleAt, taper);
  const shaftSpan: Measure = MEASURE.less(ferruleAt, collar);
  /** How much of the shaft's taper is left at its middle, from 1 at the joint. */
  const left: Measure = MEASURE.most(
    0,
    MEASURE.less(1, MEASURE.over(MEASURE.times(0.5, shaftSpan), MEASURE.less(thinAt, collar))),
  );
  const whole: Measure | undefined =
    input.massKg ?? (piece === "whole" ? bandMiddle(CUE_BANDS.mass!) : undefined);
  /** One turned length, from this far along the cue. */
  const turned = (
    name: string,
    from: Measure,
    shape: IStandingBodies.ISolid["shape"],
    material: "wood" | "steel" | "leather" | "plastic",
    density: number,
    paint: AutoMovieArchetypeCue.Colored,
  ): Record<string, IStandingBodies.IWeighed> => ({
    [name]: {
      color: colors[paint],
      shape,
      at: [from, butt, 0],
      turn: PART_FRAMES.Y_TO_POS_X_ROLL,
      material,
      weight: { type: "density", kgPerM3: density },
      drawing: dressOf(SPORT_DRESSES.cue, name),
    },
  });
  /** The wood that takes what is left of the stated weight. */
  const takesRest = (
    solids: Record<string, IStandingBodies.IWeighed>,
  ): Record<string, IStandingBodies.IWeighed> =>
    whole === undefined
      ? solids
      : Object.fromEntries(
          Object.entries(solids).map(([name, solid]) => [
            name,
            { ...solid, weight: { type: "allocated" } as const },
          ]),
        );
  const { steel, maple } = MATERIAL_DENSITIES;
  const shaft: Record<string, IStandingBodies.IWeighed> = turned(
    "shaft",
    collar,
    {
      type: "tube",
      stations: [
        { y: 0, outer: neck },
        { y: MEASURE.less(thinAt, collar), outer: tip },
        { y: shaftSpan, outer: tip },
      ],
    },
    "wood",
    maple,
    "shaft",
  );
  const bar = (
    at: Measure,
    span: Measure,
    radius: Measure,
  ): IStandingBodies.ISite => ({
    at: [at, butt, 0],
    turn: PART_FRAMES.Y_TO_POS_Z,
    surface: { type: "span", length: span, radius },
    holds: { turnX: { type: "open" } },
  });
  const grip: Measure = MEASURE.less(buttLength, collar);
  return declareStandingBodies({
    base: "cue",
    bodies: {
      cue: {
        solids: {
          ...(piece !== "shaft"
            ? {
                ...takesRest(
                  turned(
                    "butt",
                    MEASURE.times(-1, buttLength),
                    roundRod(grip, butt, neck),
                    "wood",
                    maple,
                    "butt",
                  ),
                ),
                ...turned(
                  "buttCollar",
                  MEASURE.times(-1, collar),
                  roundRod(collar, neck),
                  "steel",
                  steel,
                  "joint",
                ),
                ...turned("pin", 0, roundRod(collar, bolt), "steel", steel, "pin"),
              }
            : {}),
          ...(piece !== "butt"
            ? {
                ...turned(
                  "shaftCollar",
                  0,
                  roundRod(collar, neck, neck, bolt),
                  "steel",
                  steel,
                  "joint",
                ),
                ...(piece === "shaft" ? takesRest(shaft) : shaft),
                ...turned(
                  "ferrule",
                  ferruleAt,
                  roundRod(ferrule, tip),
                  "plastic",
                  MATERIAL_DENSITIES.abs,
                  "ferrule",
                ),
                ...turned(
                  "tip",
                  leatherAt,
                  roundRod(leather, tip),
                  "leather",
                  MATERIAL_DENSITIES.leather,
                  "tip",
                ),
              }
            : {}),
        },
        sites: {
          ...(piece !== "shaft"
            ? {
                buttGrip: bar(
                  MEASURE.times(-0.5, MEASURE.plus(buttLength, collar)),
                  grip,
                  MEASURE.times(0.5, MEASURE.plus(butt, neck)),
                ),
              }
            : {}),
          ...(piece !== "butt"
            ? {
                shaftGrip: bar(
                  MEASURE.times(0.5, MEASURE.plus(collar, ferruleAt)),
                  shaftSpan,
                  MEASURE.plus(tip, MEASURE.times(MEASURE.less(neck, tip), left)),
                ),
                tip: {
                  at: [MEASURE.less(length, buttLength), butt, 0],
                  turn: PART_FRAMES.Y_TO_POS_X,
                  surface: { type: "round", radius: tip },
                } satisfies IStandingBodies.ISite,
              }
            : {}),
        },
      },
    },
    ...(whole !== undefined ? { totalKg: whole } : {}),
  });
}
