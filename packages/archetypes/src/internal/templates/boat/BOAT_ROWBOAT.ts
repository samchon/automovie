import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { IBoatRowboat } from "./IBoatRowboat";

export const BOAT_ROWBOAT: Readonly<IBoatRowboat> = {
  forward: 32 * AutoMovieArchetypeUnits.INCH,
  stern: 0.6,
};
