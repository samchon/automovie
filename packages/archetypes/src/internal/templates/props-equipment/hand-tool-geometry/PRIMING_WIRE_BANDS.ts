import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { noted } from "../authored-measures/noted";
import { PRIMING_WIRE } from "./PRIMING_WIRE";
import { TOOL_PRIMING_SOURCE } from "./TOOL_PRIMING_SOURCE";

/** The field wire's ring and stem together, metres. */
const LENGTH: number = PRIMING_WIRE.ring + PRIMING_WIRE.field;

/** The field wire's read length. */
export const PRIMING_WIRE_BANDS: Readonly<
  Record<"length", IAutoMovieModelValue>
> = {
  length: AutoMovieArchetypeDraw.value(
    "m",
    LENGTH,
    noted(TOOL_PRIMING_SOURCE, "the 2 in ring and the 8 in field stem"),
  ),
};
