import type { AutoMovieArchetypeDeer } from "../../../../templates/animals/AutoMovieArchetypeDeer";
import { DEER_ANTLERS } from "./DEER_ANTLERS";
import { DEER_CONSTRUCTION } from "./DEER_CONSTRUCTION";

/** The mature Boso stag's antlers: measured beams with estimated tines. */
export const DEER_ANTLER_FORM: Readonly<AutoMovieArchetypeDeer.IAntlerForm> = {
  ...DEER_ANTLERS,
  ...DEER_CONSTRUCTION,
};
