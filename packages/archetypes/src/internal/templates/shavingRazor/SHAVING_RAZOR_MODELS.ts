import type { AutoMovieArchetypeShavingRazor } from "../../../templates/props/tool/AutoMovieArchetypeShavingRazor";

export const SHAVING_RAZOR_MODELS: Readonly<Record<AutoMovieArchetypeShavingRazor.Model, Readonly<Record<"length" | "mass", number>>>> = {
  edwinJagger: { length: 0.129, mass: 0.087 },
  gilletteMach3: { length: 5.4 * 0.0254, mass: 0.035 },
};
