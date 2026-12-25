import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import type { IBoatForm } from "./IBoatForm";

/** What the name of each kind of boat stands for. */
export const BOAT_FORMS: Readonly<Record<AutoMovieArchetypeBoat.Kind, Readonly<IBoatForm>>> = {
  rowboat: { stern: "transom", rowing: "sculls" },
  canoe: { stern: "sharp", rowing: "paddles" },
  launch: { stern: "transom", rowing: "sweeps" },
};
