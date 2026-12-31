import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeTrampoline } from "../../../../templates/gym/AutoMovieArchetypeTrampoline";
import { noted } from "../authored-measures/noted";

/**
 * The norm that sizes a competition trampoline.
 */
const TRAMPOLINE_FIG_SOURCE: IAutoMovieModelSource = {
  type: "document",
  title: "Fédération Internationale de Gymnastique, Apparatus Norms",
  place: "the trampoline",
  reads: "a frame 5.05 m by 2.91 m, its bed 4.28 m by 2.14 m, 1.155 m above the floor",
};

/** The band of each trampoline dimension. */
export const TRAMPOLINE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeTrampoline.Dimension, IAutoMovieModelValue>>
> = {
  height: AutoMovieArchetypeDraw.value("m", 1.155, TRAMPOLINE_FIG_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 2.14, TRAMPOLINE_FIG_SOURCE),
  length: AutoMovieArchetypeDraw.value("m", 4.28, TRAMPOLINE_FIG_SOURCE),
  margin: AutoMovieArchetypeDraw.value(
    "m",
    (5.05 - 4.28) / 2,
    noted(
      TRAMPOLINE_FIG_SOURCE,
      "half of what the frame is longer than its bed",
    ),
  ),
};
