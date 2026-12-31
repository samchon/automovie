import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

export type ICarriagePartInput = Omit<AutoMovieArchetypeCart.ICarriagePartParams, "kind">;
