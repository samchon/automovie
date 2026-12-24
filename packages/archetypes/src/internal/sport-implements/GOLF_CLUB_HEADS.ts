import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";

/**
 * What the name of a club says of its head: a driver is a hollow body behind an
 * upright back, and an iron and a putter are steel whose back lies along the
 * face.
 */
export const GOLF_CLUB_HEADS: Readonly<
  Record<
    AutoMovieArchetypeGolfClub.Kind,
    Readonly<Required<Pick<AutoMovieArchetypeGolfClub.IParams, "back">> & { color: string }>
  >
> = {
  driver: { back: "upright", color: "#2c2f33" },
  iron: { back: "leaning", color: "#b8bcc2" },
  putter: { back: "leaning", color: "#b8bcc2" },
};
