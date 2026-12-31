import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";

/** Whether each kind of chair has handrims, by which its sitter turns the wheels. */
export const WHEELCHAIR_RIMS: Readonly<Record<AutoMovieArchetypeWheelchair.Kind, boolean>> = {
  selfPropelled: true,
  transport: false,
};
