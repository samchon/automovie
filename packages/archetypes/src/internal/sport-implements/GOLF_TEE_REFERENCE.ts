import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";

/**
 * What a turned wooden tee measures below its cup where its author says
 * nothing, metres. All of it is an estimate.
 */
export const GOLF_TEE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeGolfTee.Shape, number>
> = {
  stem: 0.0018,
  head: 0.0055,
  seat: 0.003,
  lip: 0.00045,
  lipWidth: 0.0004,
  flare: 0.003,
  point: 0.0004,
};
