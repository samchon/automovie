import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypeBin.Dimension;

const lidTravel = (
  maximum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  minimum: 0,
  maximum,
  open: "minimum",
  unit: "degrees",
  source,
});

/** Limits of the construction sizes that no maker's sheet gives. */
export const BIN_LIMITS: Readonly<
  Record<
    AutoMovieArchetypeBin.Kind,
    Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>
  >
> = {
  wheelieBin: {
    wall: authoredLimit("m", "The body is a shell."),
    bar: authoredLimit("m", "The handle is a round bar."),
    wheelWidth: authoredLimit("m", "A wheel has a tread."),
    lidTravel: lidTravel(180, "The opened lid lies back over the handle."),
  },
  dumpster: {
    wall: authoredLimit("m", "The body is a shell."),
    lidThickness: authoredLimit("m", "The lid is a sheet."),
    lidTravel: lidTravel(270, "The opened lid hangs down behind the back."),
  },
};

