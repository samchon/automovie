import type {
  IAutoMoviePartCopy,
  IAutoMoviePartPlacement,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { asPartUse } from "./asPartUse";

/**
 * Build a pure placement set from named part occurrences and keyed repeated runs.
 *
 * Repeated groups use `AutoMovieArchetypePart.repeat` with explicit copy keys so
 * editing one keyed occurrence leaves unrelated copies untouched.
 */
export function declareRoomPlacementSet(
  input: AutoMovieArchetypeEnvironmentFurnishing.IPlacementSetProps,
): readonly IAutoMoviePartPlacement[] {
  const singles: IAutoMoviePartPlacement[] = (input.pieces ?? []).map(
    (piece): IAutoMoviePartPlacement => ({
      name: piece.name,
      use: asPartUse(piece.part),
      frame: piece.frame,
      ...(piece.location === undefined ? {} : { location: piece.location }),
    }),
  );
  const repeated: IAutoMoviePartPlacement[] = (input.groups ?? []).map(
    (group): IAutoMoviePartPlacement => {
      const copies: readonly IAutoMoviePartCopy[] = group.copies.map(
        (copy): IAutoMoviePartCopy => ({
          key: copy.key,
          frame: copy.frame,
          ...(copy.detail === undefined ? {} : { detail: copy.detail }),
          ...(copy.seed === undefined ? {} : { seed: copy.seed }),
          ...(copy.values === undefined ? {} : { values: copy.values }),
        }),
      );
      const repeatedUse: IAutoMoviePartUse = AutoMovieArchetypePart.repeat(
        asPartUse(group.part),
        copies,
      );
      return {
        name: group.name,
        use: repeatedUse,
        frame: group.frame,
        ...(group.location === undefined ? {} : { location: group.location }),
      };
    },
  );
  return [...singles, ...repeated];
}
