import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { MACHINE_UNITS } from "./MACHINE_UNITS";
import { SERVICE_CABINET_BANDS } from "./SERVICE_CABINET_BANDS";
import { SERVICE_CABINET_MODELS } from "./SERVICE_CABINET_MODELS";

type Dimension = AutoMovieArchetypeMachine.Dimension;

const MASS_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source: "Supply the measured empty service-cabinet mass in kilograms.",
};

/** The dimensions and catalogue models of the standing service machines. */
export function drawMachine(
  kind: AutoMovieArchetypeMachine.Kind,
  params: Omit<AutoMovieArchetypeMachine.IParams, "kind" | "location">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  Dimension,
  {
    kind: AutoMovieArchetypeMachine.Kind;
    model?: AutoMovieArchetypeMachine.Model;
  }
> {
  const option = (
    of: AutoMovieArchetypeMachine.Kind,
  ): IAutoMovieModelOption<Dimension> => {
    const entries = Object.entries<
      Readonly<Partial<Record<Dimension, number>>>
    >(SERVICE_CABINET_MODELS[of] ?? {});
    const choices =
      entries.length > 0
        ? {
            model: {
              value:
                params.model ??
                (seed === undefined ? entries[0]![0] : undefined),
              options: Object.fromEntries(
                entries.map(([model, figures]) => [model, { figures }]),
              ),
            },
          }
        : params.model !== undefined
          ? { model: { value: params.model, options: {} } }
          : undefined;
    return {
      bands: SERVICE_CABINET_BANDS[of],
      ...(choices === undefined ? {} : { choices }),
    };
  };
  return {
    family: "machine",
    units: MACHINE_UNITS,
    seed,
    fixed: params,
    limits: { mass: MASS_LIMIT },
    choices: {
      kind: {
        value: kind,
        options: {
          vendingMachine: option("vendingMachine"),
          payStation: option("payStation"),
          atm: option("atm"),
        },
      },
    },
  };
}
