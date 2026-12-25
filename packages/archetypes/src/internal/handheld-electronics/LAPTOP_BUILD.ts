import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { KEY_PITCH } from "./KEY_PITCH";

/** The build of a laptop. All of it but the pitch of full-size keys is an estimate that an author can state over. */
export const LAPTOP_BUILD: AutoMovieArchetypeLaptop.IBuild = {
  floor: 0.4,
  press: 0.2,
  room: 1.5,
  gap: 0.12,
  pitch: KEY_PITCH,
  display: { width: 0.96, height: 0.92 },
  power: { side: 0.5, depth: 0.25, travel: 0.2, opening: 1.2 },
};
