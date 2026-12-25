import type { IAutoMovieModelValue } from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { SERVICE_CABINET_MERCHANT } from "./SERVICE_CABINET_MERCHANT";
import { SERVICE_CABINET_NCR } from "./SERVICE_CABINET_NCR";
import { SERVICE_CABINET_STRADA } from "./SERVICE_CABINET_STRADA";

/**
 * The published band of each service-cabinet dimension, by kind. Complete
 * cabinet mass is supplied by the author.
 */
export const SERVICE_CABINET_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMachine.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeMachine.Dimension, IAutoMovieModelValue>>
    >
  >
> = {
  vendingMachine: {
    height: AutoMovieArchetypeBand.value(
      "m",
      1.83,
      SERVICE_CABINET_MERCHANT,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      0.813,
      SERVICE_CABINET_MERCHANT,
    ),
  },
  atm: {
    width: AutoMovieArchetypeBand.value(
      "m",
      0.77,
      noted(SERVICE_CABINET_NCR, "the fascia"),
    ),
    height: AutoMovieArchetypeBand.value(
      "m",
      1.575,
      SERVICE_CABINET_NCR,
    ),
    depth: AutoMovieArchetypeBand.value("m", 0.8, SERVICE_CABINET_NCR),
  },
  payStation: {
    width: AutoMovieArchetypeBand.value(
      "m",
      0.29,
      noted(SERVICE_CABINET_STRADA, "the body"),
    ),
    height: AutoMovieArchetypeBand.value(
      "m",
      1.488,
      noted(SERVICE_CABINET_STRADA, "the body"),
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      0.328,
      noted(SERVICE_CABINET_STRADA, "the body"),
    ),
  },
};
