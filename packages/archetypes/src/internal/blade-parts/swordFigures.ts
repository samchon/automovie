import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";

type Figures = Readonly<Record<"bladeLength" | "bladeWidth" | "hiltLength" | "mass", number>>;

/** The read model that a kind has without another choice. */
const FIRST: Readonly<Partial<Record<AutoMovieArchetypeSword.Kind, string>>> = {
  longsword: "crecy",
  armingSword: "knight",
  sabre: "officer",
};

/**
 * The sizes and the mass of a read sword, metres and kilograms.
 *
 * @param model The read model; the first one of its kind when absent.
 */
export function swordFigures(
  kind: AutoMovieArchetypeSword.Kind,
  model: string | undefined,
  reference: typeof AutoMovieArchetypeSword.REFERENCE,
): Figures {
  const models: Readonly<Partial<Record<string, Readonly<Record<string, Partial<Figures>>>>>> =
    SWORD_MODELS;
  const { bladeLength, bladeWidth, hiltLength, mass } = {
    ...reference[kind],
    ...models[kind]?.[model ?? FIRST[kind] ?? ""],
  } as Figures;
  return { bladeLength, bladeWidth, hiltLength, mass };
}
