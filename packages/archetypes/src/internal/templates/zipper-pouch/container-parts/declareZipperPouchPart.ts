import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { AutoMovieArchetypeZipperPouch } from "../../../../templates/props/AutoMovieArchetypeZipperPouch";
import { ZIPPER_POUCH_LIPS } from "../handheld-accessories/ZIPPER_POUCH_LIPS";
import { ZIPPER_POUCH_SIZE } from "../handheld-accessories/ZIPPER_POUCH_SIZE";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { framed } from "../detail-forms/framed";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { sewnWalls } from "./sewnWalls";

const SIDES = [
  { name: "front", sign: 1, turn: OBJECT_TURNS.Y_TO_POS_X },
  { name: "back", sign: -1, turn: OBJECT_TURNS.Y_TO_NEG_X },
] as const;

/**
 * A pouch whose lips part one pair after the other behind the tab of its zipper.
 *
 * Each lip starts opening when the trailing face of the slider has passed it.
 */
export function declareZipperPouchPart(
  params: AutoMovieArchetypeZipperPouch.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kg, sheet, fixed, ...own } = params;
  const stated = Object.fromEntries(
    [...Object.entries(fixed ?? {}), ...Object.entries(own)].filter(([, value]) => value !== undefined),
  );
  const statedKg: number | undefined =
    kg ?? (typeof fixed?.mass === "number" ? fixed.mass : undefined);
  const size: AutoMovieArchetypeZipperPouch.ISize = { ...ZIPPER_POUCH_SIZE, ...stated };
  const { width, depth, height, skin, seam, tab, travel } = size;
  const under = difference<never>(height, skin);
  const box = { width, height: under, depth, wall: skin };
  const lip = quotient<never>(difference<never>(width, scaled<never>(2, seam)), ZIPPER_POUCH_LIPS);
  // The closed tab stands half its run back of the middle.
  const start = scaled<never>(0.5, scaled<never>(-1, travel));
  const pull = sum<never>(height, size.tabRise);
  const forward = scaled<never>(0.5, difference<never>(size.tabDepth, size.stemDepth));
  const pieces: Record<string, IObjectPart.IPiece> = sewnWalls(
    openBoxPieces(box, { matter: "fabric" }), sheet,
  );
  const moves: Record<string, IObjectPart.IMove> = {
    zipper: {
      type: "slide",
      at: [start, height, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      range: [0, travel],
    },
  };
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    pieces[`${side}Seam`] = boxPiece([seam, skin, depth], {
      matter: "fabric",
      at: [scaled<never>(0.5, scaled<never>(sign, difference<never>(width, seam))), difference<never>(height, scaled<never>(0.5, skin)), 0],
    });
    pieces[`${side}Stop`] = boxPiece([skin, size.stopHeight, size.stopDepth], {
      matter: "steel",
      at: [scaled<never>(0.5, scaled<never>(sign, sum<never>(sum<never>(travel, tab), skin))), sum<never>(height, scaled<never>(0.5, size.stopHeight)), 0],
    });
  }
  pieces["slider"] = boxPiece([tab, size.tabRise, size.stemDepth], {
    matter: "steel",
    on: "zipper",
    at: [start, sum<never>(height, scaled<never>(0.5, size.tabRise)), 0],
  });
  pieces["tab"] = boxPiece([tab, size.tabThickness, size.tabDepth], {
    matter: "steel",
    on: "zipper",
    at: [start, pull, forward],
  });
  const cloth: Record<string, IObjectPart.IPiece> = {};
  const hinges: Record<string, IObjectPart.IMove> = {};
  const middle = sum<string>(
    difference<never>(seam, scaled<never>(0.5, width)),
    scaled<string>(difference<string>({ dimension: "{pair}" }, 0.5), lip),
  );
  for (const { name, sign, turn } of SIDES) {
    const id = `${name}Lip{pair}`;
    const across = scaled<never>(sign, depth);
    cloth[`${id}Cloth`] = boxPiece([lip, skin, scaled<never>(0.5, depth)], {
      matter: "fabric",
      on: id,
      at: [middle, difference<never>(height, scaled<never>(0.5, skin)), scaled<never>(0.25, across)],
    });
    hinges[id] = {
      type: "hinge",
      at: [middle, under, scaled<never>(0.5, across)],
      turn,
      range: [0, size.opening],
      drive: "follower",
    };
    couplings.push({
      type: "passing",
      id: `${id}Parting`,
      leader: { of: "zipper" },
      follower: { of: id },
      point: { part: "slider", offset: { x: scaled<never>(-0.5, tab) } },
      plane: { part: `${id}Cloth`, offset: { x: scaled<never>(0.5, lip) }, turn: { z: -90 } },
      over: size.lipRun,
    });
  }
  const pinch: IObjectPart.ISite["surface"] = {
    type: "rectangle",
    width: tab,
    depth: size.tabDepth,
  };
  return declareObjectPart({
    // The mass was measured on the pouch of the reference sizes.
    kg: statedKg ?? (Object.keys(stated).length === 0 ? size.mass : undefined),
    pieces: dressPieces(pieces, [
      [/^tab$/, framed("y", 0.16)],
      [/^(?:slider|leftStop|rightStop)$/, FIXTURE_DRESSES.housing],
      [/./, JOINERY_DRESSES.board],
    ]),
    moves,
    groups: [{
      index: "pair",
      first: 1,
      count: { name: "pairs", value: ZIPPER_POUCH_LIPS, least: 1, reason: "Each pair opens behind the slider." },
      each: {
        pieces: dressPieces(cloth, [[/Cloth$/, JOINERY_DRESSES.board]]),
        moves: hinges,
        rig: { couplings },
      },
    }],
    sites: {
      ...boxSites(box, "fabric"),
      thumb: {
        on: "zipper",
        at: [start, sum<never>(pull, scaled<never>(0.5, size.tabThickness)), forward],
        surface: pinch,
        matter: "steel",
      },
      index: {
        on: "zipper",
        at: [start, difference<never>(pull, scaled<never>(0.5, size.tabThickness)), forward],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: pinch,
        matter: "steel",
      },
      brace: {
        at: [difference<never>(start, tab), height, size.brace ?? scaled<never>(BRACE, depth)],
        surface: { type: "point" },
        matter: "fabric",
      },
    },
  });
}

/** Where the other hand holds the mouth, as a share of the depth from the zipper. */
const BRACE = 0.32;
