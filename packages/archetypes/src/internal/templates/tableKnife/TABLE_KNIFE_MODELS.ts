import type { AutoMovieArchetypeTableKnife } from "../../../templates/props/tool/AutoMovieArchetypeTableKnife";

export const TABLE_KNIFE_MODELS: Readonly<Record<AutoMovieArchetypeTableKnife.Model, Readonly<Record<"length" | "blade" | "bladeWidth" | "mass", number>>>> = {
  eichenlaub: { length: 0.225, blade: 0.125, bladeWidth: 0.017, mass: 0.06 },
  robertWelch: { length: 0.246, blade: 0.12, bladeWidth: 0.021, mass: 0.13 },
};
