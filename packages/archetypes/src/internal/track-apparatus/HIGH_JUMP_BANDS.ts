import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { noted } from "../authored-measures/noted";
import { HIGH_JUMP_BAR_SOURCE } from "./HIGH_JUMP_BAR_SOURCE";
import { HIGH_JUMP_BOX_SOURCE } from "./HIGH_JUMP_BOX_SOURCE";
import { HIGH_JUMP_RULES_SOURCE } from "./HIGH_JUMP_RULES_SOURCE";
import { HIGH_JUMP_WA_SOURCE } from "./HIGH_JUMP_WA_SOURCE";

/** An end piece of either bar. */
const END: Readonly<Record<"endLength" | "endWidth", IAutoMovieModelBand>> = {
  endLength: AutoMovieArchetypeBand.metres(0.15, 0.2, HIGH_JUMP_BAR_SOURCE),
  endWidth: AutoMovieArchetypeBand.metres(0.03, 0.035, HIGH_JUMP_BAR_SOURCE),
};

/** The band of each free dimension, by kind. */
export const HIGH_JUMP_BANDS: Readonly<
  Record<AutoMovieArchetypeHighJump.Kind, Readonly<Partial<Record<AutoMovieArchetypeHighJump.Dimension, IAutoMovieModelBand>>>>
> = {
  highJump: {
    length: AutoMovieArchetypeBand.metres(3.98, 4.02, HIGH_JUMP_RULES_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(0.029, 0.031, HIGH_JUMP_BAR_SOURCE),
    ...END,
  },
  poleVault: {
    length: AutoMovieArchetypeBand.metres(
      4.48,
      4.52,
      noted(
        HIGH_JUMP_WA_SOURCE,
        "Technical Rule 26.7: the crossbar 4.50 m +/- 0.02 m long in the pole vault",
      ),
    ),
    diameter: AutoMovieArchetypeBand.metres(0.029, 0.031, HIGH_JUMP_BAR_SOURCE),
    span: AutoMovieArchetypeBand.metres(
      4.28,
      4.37,
      noted(
        HIGH_JUMP_WA_SOURCE,
        "Technical Rule 28.10: the pegs 4.28 to 4.37 m apart",
      ),
    ),
    ...END,
    setback: AutoMovieArchetypeBand.metres(
      0,
      0.8,
      noted(
        HIGH_JUMP_WA_SOURCE,
        "Figure (c) TR28: the standards from the zero line to 0.80 m beyond it",
      ),
    ),
    boxLength: AutoMovieArchetypeBand.metres(1.07, 1.09, HIGH_JUMP_BOX_SOURCE),
    boxFloor: AutoMovieArchetypeBand.metres(0.99, 1.01, HIGH_JUMP_BOX_SOURCE),
    boxDepth: AutoMovieArchetypeBand.metres(0.19, 0.21, HIGH_JUMP_BOX_SOURCE),
    boxWidth: AutoMovieArchetypeBand.metres(0.59, 0.61, HIGH_JUMP_BOX_SOURCE),
    boxEnd: AutoMovieArchetypeBand.metres(0.14, 0.16, HIGH_JUMP_BOX_SOURCE),
    boxTop: AutoMovieArchetypeBand.metres(0.398, 0.418, HIGH_JUMP_BOX_SOURCE),
  },
};
