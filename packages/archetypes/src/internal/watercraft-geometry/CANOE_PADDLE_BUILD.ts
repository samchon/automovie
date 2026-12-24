import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { PADDLE_BLADE } from "./PADDLE_BLADE";

/** The making of a canoe paddle. */
export const CANOE_PADDLE_BUILD: Readonly<AutoMovieArchetypeCanoePaddle.IBuild> = {
  blade: PADDLE_BLADE,
};
