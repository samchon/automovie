import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_BANDS } from "./ARMOUR_BANDS";
import { ARMOUR_GLANCE } from "./ARMOUR_GLANCE";
import { ARMOUR_MODELS } from "./ARMOUR_MODELS";
import { ARMOUR_UNITS } from "./ARMOUR_UNITS";
import type { IArmourShell } from "./IArmourShell";
import { declareBrimmedHelmet } from "./declareBrimmedHelmet";
import { declareGauntlet } from "./declareGauntlet";
import { declareHelmet } from "./declareHelmet";
import { declareLimbGuard } from "./declareLimbGuard";
import { declareTorsoArmour } from "./declareTorsoArmour";

/**
 * Draw one read piece of armour whole and compile its shell round the body part
 * it covers, whose centre is the origin.
 *
 * @template Dimension The dimensions the piece's public form states.
 * @param kinds The kinds the caller offers, the only one first when there is no
 *   choice.
 */
export function createWornArmour<
  Dimension extends AutoMovieArchetypeArmour.Dimension,
>(
  kinds: readonly AutoMovieArchetypeArmour.Kind[],
  params: {
    kind?: AutoMovieArchetypeArmour.Kind;
    model?: AutoMovieArchetypeArmour.Model;
    measure?: Partial<IAutoMovieBodyMeasure>;
    id?: string;
  } & Partial<Record<Dimension, number>>,
  seed: number | undefined,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeArmour.Affordance,
  Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    Dimension,
    {
      kind: string;
      model?: AutoMovieArchetypeArmour.Model;
    }
  >({
    family: "armour",
    units: ARMOUR_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? kinds[0],
        options: Object.fromEntries<IAutoMovieModelOption<Dimension>>(
          kinds.map((kind) => [
            kind,
            {
              bands: ARMOUR_BANDS[kind] as NonNullable<
                IAutoMovieModelOption<Dimension>["bands"]
              >,
              choices: {
                model: {
                  value: params.model,
                  options: Object.fromEntries(
                    Object.entries(ARMOUR_MODELS[kind]).map(
                      ([model, figures]) => [
                        model,
                        {
                          figures: figures as NonNullable<
                            IAutoMovieModelOption<Dimension>["figures"]
                          >,
                        },
                      ],
                    ),
                  ),
                },
              },
            },
          ]),
        ),
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { model } = dimensions.value.choices;
  const kind = kinds.find((candidate) => candidate === dimensions.value.choices.kind);
  if (kind === undefined) throw new Error("Armour draw selected an unavailable kind");
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeArmour.Dimension, number>
  >;
  const { derived, ...shell } = declareShell(
    kind,
    model!,
    values,
    // A measure the piece reads and the author left out is refused as no number.
    params.measure as IAutoMovieBodyMeasure | undefined,
  );
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeArmour.Affordance,
    Dimension
  >({
    id: params.id ?? "armour",
    name: kind,
    dimensions: dimensions.value,
    derived: derived as Partial<Record<Dimension, number>>,
    ...shell,
    sites: [{ id: "wear", kind: "socket", at: { part: null } }],
    physics: {
      mass: values.mass,
      material: "steel",
      rests: "steel",
      ...(kind === "mail" ? {} : { outcome: { glance: ARMOUR_GLANCE } }),
    },
  });
}

function declareShell(
  kind: AutoMovieArchetypeArmour.Kind,
  model: AutoMovieArchetypeArmour.Model,
  values: Readonly<Record<AutoMovieArchetypeArmour.Dimension, number>>,
  measure: IAutoMovieBodyMeasure | undefined,
): IArmourShell {
  switch (kind) {
    case "openHelmet":
    case "closedHelmet":
      return declareHelmet(
        values,
        // The kind offers only these models.
        model as Parameters<typeof declareHelmet>[1],
        measure,
      );
    case "brimmedHelmet":
      return declareBrimmedHelmet(values, measure);
    case "cuirass":
    case "mail":
      return declareTorsoArmour(values, kind, measure);
    case "gauntlet":
      return declareGauntlet(values, measure);
    case "vambrace":
    case "greave":
      return declareLimbGuard(values, kind, measure);
  }
}
