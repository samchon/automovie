import type { IAutoMovieArchetypeError } from "@automovie/interface";

import { createArchetypeError } from "../seeded-parameters/createArchetypeError";

export function trouserError(
  axis: string,
  value: unknown,
  reason: string,
): IAutoMovieArchetypeError {
  return createArchetypeError({
    archetype: "trousers",
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "Adjust the wearer measurements, cut or leg placement.",
  });
}
