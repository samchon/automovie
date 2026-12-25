import type {
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { MICROPHONE_BANDS } from "../instrument-construction/MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "../instrument-construction/MICROPHONE_UNITS";
import { MICROPHONE_STANDS } from "./MICROPHONE_STANDS";
import { MICROPHONE_STAND_LIMITS } from "./MICROPHONE_STAND_LIMITS";

type Dimension = AutoMovieArchetypeMicrophone.Dimension;

/** The sizes that every floor stand has. */
const UPRIGHT: readonly Dimension[] = [
  "minHeight",
  "maxHeight",
  "lower",
  "upper",
  "overlap",
  "clip",
  "clipWidth",
  "mass",
];
const TOP: Readonly<
  Record<AutoMovieArchetypeMicrophone.IStandForm["top"], readonly Dimension[]>
> = { boom: ["boom", "tilt"], clip: [] };
const FOOT: Readonly<
  Record<AutoMovieArchetypeMicrophone.IStandForm["foot"], readonly Dimension[]>
> = {
  legs: ["spread", "leg", "hub"],
  base: ["baseDiameter", "baseHeight"],
};

/**
 * What a floor stand's draw asks of its author. A stand of another form than its
 * maker's takes the maker's figures of the parts that it shares with that one, and its
 * author states the rest and its mass.
 *
 * @param kind The stand.
 * @param own The form of the stand to be drawn; absent where another kind is drawn.
 * @param size Whether the maker's figures or the author's hold.
 */
export function microphoneStandOption(
  kind: AutoMovieArchetypeMicrophone.StandKind,
  own: AutoMovieArchetypeMicrophone.IStandForm | undefined,
  size: AutoMovieArchetypeMicrophone.Size | undefined,
): IAutoMovieModelOption<Dimension> {
  const maker = MICROPHONE_STANDS[kind];
  const { top, foot } = own ?? maker;
  const whole: boolean = top === maker.top && foot === maker.foot;
  const sizes: readonly Dimension[] = [...UPRIGHT, ...TOP[top], ...FOOT[foot]];
  const published: (typeof MICROPHONE_BANDS)[typeof kind] = Object.fromEntries(
    Object.entries(MICROPHONE_BANDS[kind]).filter(
      ([name]) => sizes.includes(name as Dimension) && (whole || name !== "mass"),
    ),
  );
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const name of sizes)
    if (published[name] === undefined)
      limits[name] =
        MICROPHONE_STAND_LIMITS[name] ??
        authoredLimit(MICROPHONE_UNITS[name], `The stand has a ${name}.`);
  return {
    limits,
    choices: {
      size: specimenChoice<Dimension>(size, published, MICROPHONE_UNITS),
      ...(own === undefined
        ? {}
        : { parts: foreignSizes<Dimension>(MICROPHONE_UNITS, sizes) }),
    },
  };
}
