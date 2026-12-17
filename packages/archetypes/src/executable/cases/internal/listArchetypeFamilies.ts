import type { IAutoMovieModelBand } from "@automovie/interface";

import * as animals from "../../../animals";
import * as architecture from "../../../architecture";
import * as nature from "../../../nature";
import * as vehicles from "../../../vehicles";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { isArchetypeFamily } from "./isArchetypeFamily";

/**
 * The parameters that choose each variant of a family whose variants are not
 * chosen by `kind`, and of a family that states one set of bands for every
 * variant.
 */
const VARIANTS: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>
> = {
  AutoMovieArchetypeControl: {
    lever: { kind: "lever" },
    dial: { kind: "dial" },
  },
  AutoMovieArchetypeDoor: {
    lever: { hardware: "lever" },
    knob: { hardware: "knob" },
    plate: { hardware: "plate" },
    sliding: { kind: "sliding" },
  },
};

/**
 * Every public family of animals, architecture, nature and vehicles that builds
 * models, by its export name; a family that states its bands for each kind is
 * one entry for each kind, named `<export>/<kind>`.
 *
 * A family's own `REFERENCE` stands for the dimensions it cannot draw, such as
 * a deck's length. A producer that needs a choice besides its kind, such as a
 * car's model, is checked by the cases that state that choice.
 */
export function listArchetypeFamilies(): Readonly<
  Record<string, IArchetypeFamily>
> {
  const listed: Record<string, IArchetypeFamily> = {};
  const exported: [string, unknown][] = Object.entries({
    ...animals,
    ...architecture,
    ...nature,
    ...vehicles,
  }).sort(([a], [b]): number => a.localeCompare(b));
  for (const [name, value] of exported) {
    if (!isArchetypeFamily(value)) continue;
    const base: Record<string, unknown> =
      (value as { REFERENCE?: Record<string, unknown> }).REFERENCE ?? {};
    const bands: Record<string, unknown> = value.BANDS;
    const nested: boolean = !Object.values(bands).every(isBand);
    const choices: Readonly<Record<string, Readonly<Record<string, unknown>>>> =
      VARIANTS[name] ??
      (nested
        ? Object.fromEntries(
            Object.keys(bands).map((kind: string) => [kind, { kind }]),
          )
        : {});
    if (Object.keys(choices).length === 0) {
      listed[name] = {
        create: (params, seed) => value.create({ ...base, ...params }, seed),
        BANDS: bands as Record<string, IAutoMovieModelBand>,
      };
      continue;
    }
    for (const [key, choice] of Object.entries(choices))
      listed[`${name}/${key}`] = {
        create: (params, seed) =>
          value.create({ ...base, ...choice, ...params }, seed),
        BANDS: (nested ? bands[key] : bands) as Record<
          string,
          IAutoMovieModelBand
        >,
      };
  }
  return listed;
}

function isBand(value: unknown): value is IAutoMovieModelBand {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<IAutoMovieModelBand>).minimum === "number"
  );
}
