import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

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
  [
    ["saddle", "lead"],
    ["both", "lead"],
    ["double", "lead"],
    ["trick", "lead"],
    ["pack", "lead"],
    ["bareback", "lead"],
    ["sidesaddle", "lead"],
    ["harness", "hitch"],
    ["both", "hitch"],
  ].map(([tack, site]: string[]): [string, IArchetypeCase] => [
    `horse-${tack}-${site}`,
    {
      create: () =>
        AutoMovieArchetypeHorse.create(
          { tack } as Parameters<typeof AutoMovieArchetypeHorse.create>[0],
          91,
        ),
      promises: [carries(`a horse in ${tack} tack lays the ${site}`, site)],
    },
  ]),
);
