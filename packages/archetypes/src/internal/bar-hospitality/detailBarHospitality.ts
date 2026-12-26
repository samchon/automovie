import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { lippedWall } from "../detail-forms/lippedWall";
import { turnedForm } from "../detail-forms/turnedForm";
import { BAR_HOSPITALITY_BUILD } from "./BAR_HOSPITALITY_BUILD";

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

/**
 * The spun steel walls and the turned knob of a bar tool.
 *
 * An author's own build states these outlines, so it keeps the ones that it states.
 */
export function detailBarHospitality(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeBarHospitality.Affordance, Dimension>,
  { kind, build }: AutoMovieArchetypeBarHospitality.IParams,
): Drawings {
  if (kind === "cocktailShaker" || kind === "shakerCap") {
    const bead = scaled(0.6, quantity<Dimension>("wallThickness"));
    if (kind === "shakerCap")
      // The crown turns in over the last fifth of the cap.
      return build ? [] : lippedWall(model, /^wall$/, { rows: [[0, 0], [0.78, 0], [0.86, 0.14], [0.93, 0.42]] });
    return [
      // The tin draws in at its foot and rolls out where the shoulder sits in it.
      ...lippedWall(model, /^tin$/, { rows: [[0, -0.12], [0.02, 0]], bead }),
      ...lippedWall(model, /^neck$/),
      // The shoulder rises upright and then goes over to the neck in a dome.
      ...(build ? [] : lippedWall(model, /^strainer$/, {
        rows: [[0, 0], [0.16, 0.02], [0.33, 0.1], [0.5, 0.25], [0.66, 0.46], [0.82, 0.72]],
      })),
    ];
  }
  if (build?.tamperKnob || !model.parts.some(({ id }) => id === "tamperKnob")) return [];
  const face = build?.tamperFace ?? BAR_HOSPITALITY_BUILD.tamper.tamperFace;
  const height = scaled(1 - face, quantity<Dimension>("tamperHeight"));
  const width = scaled(0.6, quantity<Dimension>("tamperDiameter"));
  return [{
    part: "tamperKnob",
    form: turnedForm([
      [0.7, 0], [0.72, 0.03], [0.63, 0.12], [0.583, 0.3], [0.6, 0.4], [0.75, 0.55], [0.93, 0.67], [1, 0.77],
      [0.985, 0.86], [0.9, 0.93], [0.7, 0.98], [0.45, 1],
    ])<Dimension>({ size: { x: width, y: height, z: width }, middle: scaled(0.5, height) }),
  }];
}
