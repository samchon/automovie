import type { GuardCarriage as MartialArtStanceFormsGuardCarriage } from "./GuardCarriage";

/**
 * The arm carriage of a form: karate's switching chamber and strike line, tai
 * chi's open palms, or a held high or low fighting guard.
 */
export type Carriage = "karate" | "taiChi" | MartialArtStanceFormsGuardCarriage;
