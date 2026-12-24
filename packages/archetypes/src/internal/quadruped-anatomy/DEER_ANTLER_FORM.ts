import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { DEER_ANTLERS } from "./DEER_ANTLERS";
import { DEER_CONSTRUCTION } from "./DEER_CONSTRUCTION";

/** The mature Boso stag's antlers: measured beams with authored tines. */
export const DEER_ANTLER_FORM: Readonly<AutoMovieArchetypeDeer.IAntlerForm> = {
  ...DEER_ANTLERS,
  ...DEER_CONSTRUCTION,
  color: "#b2a184",
};
