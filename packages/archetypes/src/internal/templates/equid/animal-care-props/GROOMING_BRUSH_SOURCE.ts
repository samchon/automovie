import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The two body brushes read: Kerbl's Covalliero, 17 x 8 cm with 3 cm bristles
 * (kerbl.com product 13839), and Shires' EZI-Groom Premium, 200 x 85 mm with 25
 * mm bristles (equusnow.com listing).
 */
export const GROOMING_BRUSH_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "document",
      title: "Kerbl, Covalliero horse brush",
      place: "product 13839",
      reads: "17 x 8 cm, 3 cm bristles",
    },
    {
      type: "document",
      title: "Shires, EZI-Groom Premium body brush",
      place: "the listing at equusnow.com",
      reads: "200 x 85 mm, 25 mm bristles",
    },
  ],
};
