import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

export type ILimberPartInput = Omit<AutoMovieArchetypeCart.IUnlistedPartParams, "kind">;
