import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";

/** Keep the whole grip between the sill and head in the chosen height frame. */
export function windowHandleConstraints(
  walled: boolean,
  radius: number,
): readonly IAutoMovieModelConstraint<AutoMovieArchetypeWindow.DrawDimension>[] {
  const foot = walled ? { sillHeight: -1 } : {};
  return [
    {
      terms: { handleHeight: 1, ...foot },
      minimum: radius,
      reason: "The handle stands above the sill.",
    },
    {
      terms: { handleHeight: -1, height: 1, ...(walled && { sillHeight: 1 }) },
      minimum: radius,
      reason: "The handle stands below the sash's top.",
    },
  ];
}
