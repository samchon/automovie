import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeEscalator.Dimension;

/** The two circular transitions and their common tangent span the storey rise. */
export const ESCALATOR_LAWS: NonNullable<IAutoMovieModelDraw<Dimension>["laws"]> = {
  halfIncline: scaled(0.5, quantity<Dimension>("incline")),
  lowerProjection: { type: "projection", length: "lowerRadius", angle: "incline", axis: "along" },
  lowerHalfChord: { type: "projection", length: "lowerRadius", angle: "halfIncline", axis: "across" },
  lowerApothem: { type: "projection", length: "lowerRadius", angle: "halfIncline", axis: "along" },
  upperProjection: { type: "projection", length: "upperRadius", angle: "incline", axis: "along" },
  upperHalfChord: { type: "projection", length: "upperRadius", angle: "halfIncline", axis: "across" },
  upperApothem: { type: "projection", length: "upperRadius", angle: "halfIncline", axis: "along" },
  tangentRise: difference<Dimension>(
    quantity("rise"),
    sum<Dimension>(
      difference<Dimension>(quantity("lowerRadius"), quantity("lowerProjection")),
      difference<Dimension>(quantity("upperRadius"), quantity("upperProjection")),
    ),
  ),
  tangentLength: { type: "incline", projection: "tangentRise", angle: "incline", axis: "across" },
};
