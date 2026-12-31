import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { IBoatLaunch } from "./IBoatLaunch";

export const BOAT_LAUNCH: Readonly<IBoatLaunch> = {
  thwarts: 5,
  room: 28 * AutoMovieArchetypeUnits.INCH,
  below: 7 * AutoMovieArchetypeUnits.INCH,
};
