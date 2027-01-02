import type { AutoMovieArchetypeWallet } from "../../../../templates/props/AutoMovieArchetypeWallet";

export const WALLET_REFERENCE = {
  width: 0.11,
  height: 0.09,
  thickness: 0.018,
  foldTravel: 175,
  mass: 0.08,
} as const satisfies Omit<AutoMovieArchetypeWallet.IParams, "location" | "id">;
