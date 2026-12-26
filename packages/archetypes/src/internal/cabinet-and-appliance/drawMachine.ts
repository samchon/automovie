import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { MachineDimension } from "./MachineDimension";
import type { MachineKind } from "./MachineKind";
import type { MachineModel } from "./MachineModel";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { MACHINE_UNITS } from "./MACHINE_UNITS";
import { SERVICE_CABINET_BANDS } from "./SERVICE_CABINET_BANDS";
import { SERVICE_CABINET_MODELS } from "./SERVICE_CABINET_MODELS";

type Dimension = MachineDimension;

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
  kind: MachineKind,
  params: IMachineDrawParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const models: Readonly<
    Partial<
      Record<
        MachineKind,
        Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = SERVICE_CABINET_MODELS;
  const option = (
    of: MachineKind,
  ): IAutoMovieModelOption<Dimension> => {
    const entries = Object.entries<
      Readonly<Partial<Record<Dimension, number>>>
    >(models[of] ?? {});
    const catalogue =
      entries.length > 0
        ? {
            choices: {
              model: {
                value: params.model,
                options: Object.fromEntries(
                  entries.map(([model, figures]) => [model, { figures }]),
                ),
              },
            },
            fixes: ["width"] as const,
          }
        : params.model !== undefined
          ? // A kind without models takes none by name.
            {
              choices: { model: { value: params.model, options: { none: {} } } },
              fixes: [],
            }
          : undefined;
    return {
      choices: {
        sizes: specimenChoice<Dimension>(
          params.sizes,
          SERVICE_CABINET_BANDS[of],
          MACHINE_UNITS,
          undefined,
          catalogue,
        ),
      },
    };
  };
  const { width, height, depth, mass } = params;
  return {
    family: "machine",
    units: MACHINE_UNITS,
    seed,
    fixed: { width, height, depth, mass },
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

/** What a machine's draw reads of its parameters. */
interface IMachineDrawParams extends Readonly<
  Partial<Record<Dimension, number>>
> {
  readonly model?: MachineModel;
  readonly sizes?: "published" | "specimen";
}
