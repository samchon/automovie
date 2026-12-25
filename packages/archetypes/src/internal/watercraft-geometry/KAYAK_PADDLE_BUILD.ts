import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { PADDLE_BLADE } from "./PADDLE_BLADE";

/** The making of a kayak paddle. The ferrule is an estimate that an author can state over. */
export const KAYAK_PADDLE_BUILD: Readonly<AutoMovieArchetypeKayakPaddle.IBuild> = {
  blade: PADDLE_BLADE,
  ferrule: 1.16,
};
