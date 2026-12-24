import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/**
 * How each kind's head is built: strings in a frame, by their usual number
 * along and across it, a wooden blade between two rubbers, or a pierced core.
 */
export const RACKET_SHAPES: Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    | {
        readonly type: "strung";
        readonly mains: number;
        readonly crosses: number;
        readonly throat: AutoMovieArchetypeRacket.Throat;
      }
    | { readonly type: "blade" }
    | {
        readonly type: "core";
        readonly throat: AutoMovieArchetypeRacket.Throat;
      }
  >
> = {
  tennis: { type: "strung", mains: 16, crosses: 19, throat: "split" },
  badminton: { type: "strung", mains: 22, crosses: 21, throat: "shaft" },
  squash: { type: "strung", mains: 14, crosses: 18, throat: "shaft" },
  tableTennis: { type: "blade" },
  padel: { type: "core", throat: "shaft" },
};
