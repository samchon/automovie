import { HANDCUFFS_REFERENCE } from "./HANDCUFFS_REFERENCE";
import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHandcuffs } from "../../../../templates/props/AutoMovieArchetypeHandcuffs";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { HANDCUFFS_COLORS } from "../wearable-geometry/HANDCUFFS_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { HANDCUFFS_BANDS } from "../wearable-geometry/HANDCUFFS_BANDS";
import { HANDCUFFS_BUILD } from "../wearable-geometry/HANDCUFFS_BUILD";
import { HANDCUFFS_MODELS } from "../wearable-geometry/HANDCUFFS_MODELS";
import { cutPiece } from "./cutPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/** The straight pieces that make each strand. */
const PIECES: number = 6;

/** The two cuffs. `sign` is 1 for the one at `-X`, whose lock box has the chain at its `+X` side. */
const CUFFS = [
  { name: "worn", swing: "swing", wear: "wear", keyhole: "keyhole", sign: 1 },
  { name: "linked", swing: "linkedSwing", wear: "linkedWear", keyhole: "linkedKeyhole", sign: -1 },
] as const;

/**
 * A pair of handcuffs lying flat and closed, joined along `X` by their taut chain. Each single
 * strand swings on its pin through the slot of the lock box, whose pawl lets it only close
 * until the key turns.
 */
export function declareHandcuffsPart(
  params: AutoMovieArchetypeHandcuffs.IPartParams = {},
): IAutoMoviePartAssembly {
  const references: typeof AutoMovieArchetypeHandcuffs.REFERENCE = HANDCUFFS_REFERENCE;
  const colors = { ...HANDCUFFS_COLORS, ...params.colors };
  const model: AutoMovieArchetypeHandcuffs.Model = params.model ?? "700C";
  const usual = { ...references[model], ...HANDCUFFS_MODELS[model] };
  const chosen = { ...references["700C"], ...usual };
  // A pair weighs the same however tightly it is closed.
  const { size, kg } = ownSizes(
    {
      link: chosen.link,
      boxHeight: chosen.boxHeight,
      boxWidth: chosen.boxWidth,
      chain: chosen.chain,
      mass: chosen.mass,
    },
    params,
    [params.strand, params.boxLength, params.slotDepth, params.play],
  );
  const strand: number = params.strand ?? chosen.strand;
  const boxLength: number = params.boxLength ?? chosen.boxLength;
  const slotDepth = params.slotDepth ?? times(0.7, boxLength);
  const perimeter: Measure = params.perimeter ?? publishedSize(HANDCUFFS_BANDS.perimeter);
  const opening: number = params.opening ?? chosen.opening;
  const tightening: number = params.tightening ?? chosen.tightening;
  const { tooth } = { ...HANDCUFFS_BUILD, ...params.build };
  const { chain, link, boxWidth } = size;
  const bore = over(perimeter, times(2, Math.PI));
  const ring = plus(bore, strand);
  const pivot = plus(bore, ring);
  const slot = plus(strand, params.play ?? chosen.play);
  const high: Measure = times(0.5, size.boxHeight);
  // The two fixed strands fill what the slot leaves of the box's height.
  const cheek: Measure = times(0.5, less(high, slot));
  const steel = { matter: "steel" } as const;

  const pieces: Record<string, IObjectPart.IPiece> = {
    chain: rodPiece(link, chain, {
      ...steel,
      color: colors.chain,
      at: [0, high, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  const sites: Record<string, IObjectPart.ISite> = {
    grip: bodyGrip([0, high, 0], "x+y", chain, link, steel),
  };
  for (const { name, swing, wear, keyhole, sign } of CUFFS) {
    /** A place so far out from the box's end toward its cuff. */
    const x = (out: Measure): Measure => times(scaled<never>(-1, sign), plus(times(0.5, chain), boxLength, out));
    const middle: IObjectPart.Point = [x(bore), high, 0];
    const strandOf = (
      radius: Measure,
      from: 0 | 180,
      rise: Measure,
      on?: string,
    ): IObjectPart.IPiece => ({
      ...steel,
      color: colors.strands,
      shape: {
        type: "path",
        points: [
          {
            center: { x: 0, y: 0 },
            radii: { x: ring, y: ring },
            from,
            to: plus(from, 180),
            segments: PIECES,
          },
        ],
        radius,
        round: true,
      },
      at: [middle[0], plus(high, rise), 0],
      // Lays the first half circle toward `+Z` and the second toward `-Z`.
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      ...(on !== undefined ? { on } : {}),
    });
    pieces[`${name}Double`] = strandOf(cheek, 180, plus(slot, cheek));
    pieces[`${name}DoubleUnder`] = strandOf(cheek, 180, times(-1, plus(slot, cheek)));
    pieces[`${name}Single`] = strandOf(strand, 0, 0, swing);
    pieces[`${name}Pivot`] = rodPiece(strand, size.boxHeight, {
      ...steel,
      color: colors.strands,
      at: [x(pivot), high, 0],
    });
    // The lock box seen from the side, its slot open toward the cuff.
    const mouth = times(scaled<never>(-1, sign), times(0.5, boxLength));
    const back = times(-1, mouth);
    const floor = plus(mouth, times(sign, slotDepth));
    const outline = [
      { x: mouth, y: times(-1, high) },
      { x: back, y: times(-1, high) },
      { x: back, y: high },
      { x: mouth, y: high },
      { x: mouth, y: slot },
      { x: floor, y: slot },
      { x: floor, y: times(-1, slot) },
      { x: mouth, y: times(-1, slot) },
    ];
    pieces[`${name}Box`] = cutPiece(
      sign === 1 ? outline : outline.reverse(),
      boxWidth,
      { ...steel, color: colors.boxes, at: [x(times(-0.5, boxLength)), high, 0] },
    );
    moves[swing] = {
      type: "hinge",
      // Out, the toothed end leaves the box toward `+Z`.
      range: [times(-1, tightening), opening],
      at: [x(pivot), high, 0],
      turn: sign === 1 ? OBJECT_TURNS.Y_TO_NEG_Y : OBJECT_TURNS.IDENTITY,
    };
    sites[wear] = {
      ...steel,
      at: [middle[0], high, times(-1, bore)],
      turn: sign === 1 ? OBJECT_TURNS.Y_TO_POS_Z : [0, Math.SQRT1_2, Math.SQRT1_2, 0],
      surface: { type: "point" },
    };
    sites[keyhole] = {
      at: [x(times(-0.5, boxLength)), size.boxHeight, 0],
      ...(sign === -1 ? { turn: OBJECT_TURNS.TURN_180_Y } : {}),
      surface: { type: "point" },
    };
    // From the tightest place to the one where the toothed end leaves the slot.
    const held = { least: times(-1, tightening), most: over(times(180, slotDepth), times(Math.PI, pivot)) } as const;
    couplings.push({
      type: "sum",
      id: `${swing}Pawl`,
      terms: [{ coordinate: { of: swing }, factor: 1 }],
      range: held,
      while: [
        { coordinate: { of: swing }, range: held },
        { coordinate: { of: `${name}Key` }, range: { least: 0, most: 0 } },
      ],
      oneWay: { toward: "smaller", pitch: tooth },
    });
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, PROP_DETAILS.handcuffs),
    moves,
    sites,
    rig: {
      channels: ["wornKey", "linkedKey"].map(releaseChannel),
      couplings,
      symmetries: sidesAlike([
        ["wear", "linkedWear"],
        ["keyhole", "linkedKeyhole"],
        ["swing", "linkedSwing"],
        ["wornKey", "linkedKey"],
      ]),
    },
  });
}
