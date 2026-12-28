import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BOOK_COLORS } from "../handheld-accessories/BOOK_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** Estimated thickness of a paperback's cover, metres. */
const COVER: number = 0.0003;

/** The reference paperback as a whole, whose bulky pages hold air, kilograms per cubic metre. */
const BULK: number = 380;

/** A closed book on its back, its spine at `-X`: two covers, two halves of pages and one leaf. */
export function declareBookPart(
  params: AutoMovieArchetypeBook.IPartParams,
  reference: typeof AutoMovieArchetypeBook.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, cover: COVER }, params);
  const { width, length, thickness, leaf, cover } = size;
  const half: Measure = scaled<string>(0.5, thickness);
  // Both halves of the pages close round the turning leaf.
  const pages: Measure = difference<string>(
    scaled<string>(0.5, difference<string>(thickness, leaf)),
    cover,
  );
  const right: Measure = scaled<string>(0.5, width);
  const spine: Measure = scaled<string>(-0.5, width);
  const middle: Measure = scaled<string>(0.5, sum<string>(leaf, pages));
  const outer: Measure = difference<string>(half, scaled<string>(0.5, cover));
  const lid: Measure = difference<string>(thickness, cover);
  const colors = { ...BOOK_COLORS, ...params.colors };
  const sheet = (
    colored: AutoMovieArchetypeBook.Colored,
    thick: Measure,
    height: Measure,
    on?: string,
  ): IObjectPart.IPiece =>
    boxPiece([width, thick, length], {
      matter: "paper",
      color: colors[colored],
      kgPerM3: BULK,
      at: [0, height, 0],
      ...(on !== undefined ? { on } : {}),
    });
  const opening = (height: Measure): IObjectPart.IMove => ({
    type: "hinge",
    range: [0, 180],
    at: [spine, height, 0],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  });
  const edge = (thick: Measure, height: Measure, on: string): IObjectPart.ISite =>
    bodyGrip([right, height, 0], "z+x", length, scaled<string>(0.5, thick), {
      matter: "paper",
      on,
    });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        backCover: sheet("cover", cover, difference<string>(half, outer)),
        back: sheet("pages", pages, difference<string>(half, middle)),
        leaf: sheet("pages", leaf, half, "page"),
        front: sheet("pages", pages, sum<string>(half, middle), "hinge"),
        frontCover: sheet("cover", cover, sum<string>(half, outer), "cover"),
      },
      FITTING_DETAILS.book,
    ),
    moves: {
      hinge: opening(half),
      cover: { ...opening(lid), on: "hinge" },
      page: opening(half),
    },
    sites: {
      grip: bodyGrip([spine, half, 0], "z+y", length, half, { matter: "paper" }),
      face: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        matter: "paper",
        on: "cover",
      },
      edge: edge(pages, sum<string>(half, middle), "hinge"),
      "cover-edge": edge(cover, sum<string>(half, outer), "cover"),
      "page-edge": bodyGrip([right, half, 0], "z+y", length, scaled<string>(0.5, leaf), {
        matter: "paper",
        on: "page",
      }),
    },
  });
}
