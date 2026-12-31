import { AutoMovieArchetypeHorse } from "../../templates/animals/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

/** The site is on the model, anywhere: its distance from the origin is finite. */
function carries(name: string, site: string): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from: { at: {} }, to: { site } },
    least: 0,
  };
}

/** Each tack that a horse is led, ridden or hitched in lays the sites it names. */
export const tackCases: Readonly<Record<string, IArchetypeCase>> = Object.fromEntries(
  ([
    ["saddle", "lead"],
    ["both", "lead"],
    ["double", "lead"],
    ["trick", "lead"],
    ["pack", "lead"],
    ["bareback", "lead"],
    ["sidesaddle", "lead"],
    ["harness", "hitch"],
    ["both", "hitch"],
  ] as const).map(([tack, site]): [string, IArchetypeCase] => [
    `horse-${tack}-${site}`,
    {
      create: () =>
        asPartCase("case", AutoMovieArchetypeHorse.part(
          { ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment[tack] }), { seed: 91 }),
      promises: [carries(`a horse in ${tack} tack lays the ${site}`, site)],
    },
  ]),
);
