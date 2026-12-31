import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSled } from "../../../../templates/gym/AutoMovieArchetypeSled";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { SLED_MODELS } from "../training-apparatus/SLED_MODELS";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";
import { specimenPart } from "./specimenPart";

type Measure = IStandingBodies.Measure;

/**
 * A weighted push sled (prowler) running along `+Z` from its rear edge at the origin, with
 * two upright push poles rising from its rear corners.
 */
export function declareSledPart(
  input: AutoMovieArchetypeSled.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.model === "specimen")
    return specimenPart<"length" | "width" | "height" | "massKg">(
      "sled", { length: "m", width: "m", height: "m", massKg: "kg" }, input,
      (size) => build(input, size("length"), size("width"), size("height"), size("massKg")),
    );
  const modelKey = input.model ?? "Slice";
  const model = SLED_MODELS[modelKey];
  return build(input, input.length ?? model.length, input.width ?? model.width,
    input.height ?? model.height, input.massKg ?? model.mass);
}

function build(
  input: AutoMovieArchetypeSled.IPartParams,
  length: Measure,
  width: Measure,
  height: Measure,
  massKg: Measure,
): IAutoMoviePartAssembly {
  const spacing: Measure = input.spacing ?? 0.5;
  const base: Measure = input.base ?? 0.1;
  const pole: Measure = input.pole ?? 0.04;
  const poleInset: Measure = input.poleInset ?? pole;
  const hand: Measure = input.hand ?? 0.12;
  const poleMass: Measure = input.poleMass ?? 2.3;
  const colors = { ...TRAINING_COLORS.sled, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.sled, piece);

  const halfSpacing: Measure = MEASURE.times(0.5, spacing);
  const poleRadius: Measure = MEASURE.times(0.5, pole);
  const poleHeight: Measure = MEASURE.less(height, base);

  return declareStandingBodies({
    base: "sled",
    bodies: {
      sled: {
        solids: {
          base: {
            material: "steel",
            color: colors.base,
            weight: { type: "allocated" },
            shape: { type: "box", width, height: base, depth: length },
            at: [0, MEASURE.times(0.5, base), MEASURE.times(0.5, length)],
            drawing: dress("base"),
          },
          leftPole: {
            material: "steel",
            color: colors.poles,
            weight: { type: "measured", kg: poleMass },
            shape: roundRod(poleHeight, poleRadius),
            at: [halfSpacing, base, poleInset],
            drawing: dress("leftPole"),
          },
          rightPole: {
            material: "steel",
            color: colors.poles,
            weight: { type: "measured", kg: poleMass },
            shape: roundRod(poleHeight, poleRadius),
            at: [MEASURE.times(-1, halfSpacing), base, poleInset],
            drawing: dress("rightPole"),
          },
        },
        sites: {
          top: {
            at: [0, base, MEASURE.times(0.5, length)],
            surface: { type: "rectangle", width, depth: length },
          },
          left: {
            at: [halfSpacing, MEASURE.less(height, hand), poleInset],
            turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: { type: "span", length: hand, radius: poleRadius },
            holds: { turnX: { type: "open" } },
          },
          right: {
            at: [MEASURE.times(-1, halfSpacing), MEASURE.less(height, hand), poleInset],
            turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: { type: "span", length: hand, radius: poleRadius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["left", "right"]])],
    },
  });
}
