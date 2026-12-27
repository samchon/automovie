import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { noted } from "../authored-measures/noted";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { HIGH_JUMP_RULES_SOURCE } from "./HIGH_JUMP_RULES_SOURCE";
import { HIGH_JUMP_WA_SOURCE } from "./HIGH_JUMP_WA_SOURCE";

type Dimension = AutoMovieArchetypeHighJump.Dimension;

const ABOVE = ruleLimit<Dimension>(
  "m",
  0.1,
  null,
  noted(
    HIGH_JUMP_WA_SOURCE,
    "Technical Rule 27.6: the uprights at least 0.10 m above the bar",
  ),
);

/** What the name of an apparatus says of it. */
interface IRow {
  /** The model's name. */
  readonly name: string;

  /** What the bar lies on. */
  readonly holds: AutoMovieArchetypeHighJump.Holds;

  /** Whether a planting box is sunk before it. */
  readonly box: boolean;

  /** The least gap between the bar's ends and the uprights, metres. */
  readonly clear: number;

  /** What the rules bound beside the bands. */
  readonly limits: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;
}

/** Each event's apparatus as its rules have it. */
export const HIGH_JUMP_APPARATUS: Readonly<
  Record<AutoMovieArchetypeHighJump.Kind, IRow>
> = {
  highJump: {
    name: "high jump",
    holds: "supports",
    box: false,
    // The rule's figure keeps the bar's ends 10 mm from the uprights.
    clear: 0.01,
    limits: {
      above: ABOVE,
      span: ruleLimit("m", 4, 4.04, HIGH_JUMP_RULES_SOURCE),
    },
  },
  poleVault: {
    name: "pole vault",
    holds: "pegs",
    box: true,
    clear: 0,
    limits: {
      above: ABOVE,
      pegDiameter: {
        ...authoredLimit<Dimension>("m", noted(HIGH_JUMP_WA_SOURCE, "Technical Rule 28.10: pegs 13 mm through at most")),
        maximum: 0.013,
      },
      pegLength: {
        ...authoredLimit<Dimension>("m", noted(HIGH_JUMP_WA_SOURCE, "Technical Rule 28.10: pegs 55 mm long at most")),
        maximum: 0.055,
      },
      pegBacking: ruleLimit(
        "m",
        0.035,
        0.04,
        noted(HIGH_JUMP_WA_SOURCE, "Technical Rule 28.10: backings 35 to 40 mm above the pegs"),
      ),
    },
  },
};
