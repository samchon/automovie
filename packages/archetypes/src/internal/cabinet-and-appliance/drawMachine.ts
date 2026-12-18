import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { MACHINE_UNITS } from "./MACHINE_UNITS";
import { SERVICE_CABINET_BANDS } from "./SERVICE_CABINET_BANDS";
import { SERVICE_CABINET_MODELS } from "./SERVICE_CABINET_MODELS";

/** The dimensions and catalogue models of the standing service machines. */
export function drawMachine(
  kind: AutoMovieArchetypeMachine.Kind,
  params: Omit<AutoMovieArchetypeMachine.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeMachine.Dimension,
  {
    kind: AutoMovieArchetypeMachine.Kind;
    model?: AutoMovieArchetypeMachine.Model;
  }
> {
  const option = (
    of: AutoMovieArchetypeMachine.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeMachine.Dimension> => ({
    bands: SERVICE_CABINET_BANDS[of],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<
            Readonly<Partial<Record<AutoMovieArchetypeMachine.Dimension, number>>>
          >(SERVICE_CABINET_MODELS[of] ?? {}).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
  });
  return {
    family: "machine",
    units: MACHINE_UNITS,
    seed,
    fixed: params,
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
