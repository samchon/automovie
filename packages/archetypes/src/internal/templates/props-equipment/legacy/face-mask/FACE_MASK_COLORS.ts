import type { AutoMovieArchetypeFaceMask } from "../../../../../templates/props/AutoMovieArchetypeFaceMask";

const FITTINGS = {
  loops: "#f4f4f2",
  pleats: "#6ea9c2",
  wire: "#cfd3d6",
} as const;

/** Authored colors of each mask; no product was matched. */
export const FACE_MASK_COLORS: Readonly<
  Record<AutoMovieArchetypeFaceMask.Kind, Readonly<Record<AutoMovieArchetypeFaceMask.Colored, string>>>
> = {
  pleatedSurgical: { shell: "#8fc4d8", ...FITTINGS },
  cloth: { shell: "#4b5563", ...FITTINGS },
  respirator: { shell: "#eef0ee", ...FITTINGS },
};
