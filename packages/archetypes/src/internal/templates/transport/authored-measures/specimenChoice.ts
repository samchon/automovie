import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * Where an object's sizes come from: `published` takes one maker's figures and
 * `specimen` the author's, each of which it then requires.
 *
 * @param value The author's choice; `published` when absent.
 * @param published The maker's sizes and ranges.
 * @param units The family's units.
 * @param limits Limits of the specimen that are more than "above zero".
 * @param catalogue The maker's own choices, such as its standard sizes, and the
 *   dimensions they fix, which a specimen states too. A specimen is none of the
 *   maker's, so one named beside it is reported.
 * @returns The choice, for an axis of the family's draw.
 */
export function specimenChoice<D extends string>(
  value: "published" | "specimen" | undefined,
  published: Readonly<Partial<Record<
    D,
    IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>> | IAutoMovieModelValue
  >>>,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  limits?: Readonly<Partial<Record<D, IAutoMovieModelLimit<D>>>>,
  catalogue?: {
    choices: NonNullable<IAutoMovieModelOption<D>["choices"]>;
    fixes: readonly D[];
    defaults?: Readonly<Record<string, string>>;
  },
): IAutoMovieModelChoice<D, "published" | "specimen"> {
  const authored: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key of [
    ...(Object.keys(published) as D[]),
    ...(catalogue?.fixes ?? []),
  ])
    authored[key] =
      limits?.[key] ?? authoredLimit(units[key], `The specimen has a ${key}.`);
  // An axis needs an option, and a specimen's is that it has none of them.
  const named = Object.entries(catalogue?.choices ?? {})
    .filter(([, choice]) => choice.value !== undefined)
    .map(([axis, { value: name }]) => [
      axis,
      { value: name, options: { none: {} } },
    ]);
  const publishedChoices =
    catalogue?.choices === undefined
      ? undefined
      : catalogue.defaults === undefined
        ? catalogue.choices
        : Object.fromEntries(
            Object.entries(catalogue.choices).map(([axis, choice]) => [
              axis,
              { ...choice, value: choice.value ?? catalogue.defaults?.[axis] },
            ]),
          );
  return {
    value: value ?? "published",
    options: {
      published: { bands: published, choices: publishedChoices },
      specimen: {
        limits: authored,
        choices: named.length > 0 ? Object.fromEntries(named) : undefined,
      },
    },
  };
}
