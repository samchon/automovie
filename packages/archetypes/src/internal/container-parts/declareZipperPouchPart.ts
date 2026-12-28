import type {
  IAutoMovieModelCoupling,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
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

/** The lips along each side of the mouth. */
const LIPS = 4;

const SIDES = [
  { name: "front", sign: 1, turn: OBJECT_TURNS.Y_TO_POS_X },
  { name: "back", sign: -1, turn: OBJECT_TURNS.Y_TO_NEG_X },
] as const;

/**
 * A pouch whose lips part one pair after the other behind the tab of its zipper.
 *
 * The sizes are plain numbers, because the rows of the law between the tab and a lip are.
 */
export function declareZipperPouchPart(
  params: AutoMovieArchetypeZipperPouch.IPartParams,
): IAutoMoviePartAssembly {
  const { kg, ...own } = params;
  const stated = Object.fromEntries(
    Object.entries(own).filter(([, value]) => value !== undefined),
  );
  const size: AutoMovieArchetypeZipperPouch.ISize = { ...ZIPPER_POUCH_SIZE, ...stated };
  const { width, depth, height, skin, seam, tab, travel } = size;
  const under: number = height - skin;
  const box = { width, height: under, depth, wall: skin };
  const lip: number = (width - 2 * seam) / LIPS;
  // The closed tab stands half its run back of the middle.
  const start: number = -travel / 2;
  const pull: number = height + size.tabRise;
  const forward: number = (size.tabDepth - size.stemDepth) / 2;
  const pieces: Record<string, IObjectPart.IPiece> = openBoxPieces(box, { matter: "fabric" });
  const moves: Record<string, IObjectPart.IMove> = {
    zipper: {
      type: "slide",
      at: [start, height, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      range: [0, travel],
    },
  };
  const couplings: IAutoMovieModelCoupling[] = [];
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    pieces[`${side}Seam`] = boxPiece([seam, skin, depth], {
      matter: "fabric",
      at: [(sign * (width - seam)) / 2, height - skin / 2, 0],
    });
    pieces[`${side}Stop`] = boxPiece([skin, size.stopHeight, size.stopDepth], {
      matter: "steel",
      at: [(sign * (travel + tab + skin)) / 2, height + size.stopHeight / 2, 0],
    });
  }
  pieces["slider"] = boxPiece([tab, size.tabRise, size.stemDepth], {
    matter: "steel",
    on: "zipper",
    at: [start, height + size.tabRise / 2, 0],
  });
  pieces["tab"] = boxPiece([tab, size.tabThickness, size.tabDepth], {
    matter: "steel",
    on: "zipper",
    at: [start, pull, forward],
  });
  for (let index = 0; index < LIPS; index++) {
    const near: number = seam - width / 2 + index * lip;
    // The slider's trailing face has passed the lip's far edge.
    const passed: number = near + lip + tab / 2 - start;
    for (const { name, sign, turn } of SIDES) {
      const id = `${name}Lip${index + 1}`;
      pieces[`${id}Cloth`] = boxPiece([lip, skin, depth / 2], {
        matter: "fabric",
        on: id,
        at: [near + lip / 2, height - skin / 2, (sign * depth) / 4],
      });
      moves[id] = {
        type: "hinge",
        at: [near + lip / 2, under, (sign * depth) / 2],
        turn,
        range: [0, size.opening],
        drive: "follower",
      };
      couplings.push({
        type: "table",
        id: `${id}Parting`,
        leader: { of: "zipper" },
        follower: { of: id },
        rows: [
          { leader: 0, follower: 0 },
          { leader: passed, follower: 0 },
          { leader: passed + size.lipRun, follower: size.opening },
        ],
      });
    }
  }
  const pinch: IObjectPart.ISite["surface"] = {
    type: "rectangle",
    width: tab,
    depth: size.tabDepth,
  };
  return declareObjectPart({
    // The mass was measured on the pouch of the reference sizes.
    kg: kg ?? (Object.keys(stated).length === 0 ? size.mass : undefined),
    pieces: dressPieces(pieces, [
      [/^tab$/, framed("y", 0.16)],
      [/^(?:slider|leftStop|rightStop)$/, FIXTURE_DRESSES.housing],
      [/./, JOINERY_DRESSES.board],
    ]),
    moves,
    rig: { couplings },
    sites: {
      ...boxSites(box, "fabric"),
      thumb: {
        on: "zipper",
        at: [start, pull + size.tabThickness / 2, forward],
        surface: pinch,
        matter: "steel",
      },
      index: {
        on: "zipper",
        at: [start, pull - size.tabThickness / 2, forward],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: pinch,
        matter: "steel",
      },
      brace: {
        at: [start - tab, height, size.brace ?? BRACE * depth],
        surface: { type: "point" },
        matter: "fabric",
      },
    },
  });
}

/** Where the other hand holds the mouth, as a share of the depth from the zipper. */
const BRACE = 0.32;
