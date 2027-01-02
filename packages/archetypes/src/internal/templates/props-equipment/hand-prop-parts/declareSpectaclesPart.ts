import { SPECTACLES_REFERENCE } from "./SPECTACLES_REFERENCE";
import { SPECTACLES_READING_REFERENCE } from "./SPECTACLES_READING_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSpectacles } from "../../../../templates/props/AutoMovieArchetypeSpectacles";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { publishedSize } from "../authored-measures/publishedSize";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { cutOutline } from "../device-forms/cutOutline";
import { SPECTACLES_COLORS } from "../wearable-geometry/SPECTACLES_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { WORN_PROP_DRAW_BANDS } from "../wearable-geometry/WORN_PROP_DRAW_BANDS";
import { cutPiece } from "./cutPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Density of cellulose acetate, of which frames are cut, kg/m쨀. */
const ACETATE: number = 1300;

/**
 * The two sides: `back` is how many thicknesses behind the front a hinge stands, as the left
 * temple folds first, and `hold` lays a site with `+X` to the tip and `+Y` outward.
 */
const SIDES = [
  { name: "left", own: "Left", sign: 1, back: 0.5, hold: [0.5, 0.5, -0.5, 0.5] },
  { name: "right", own: "Right", sign: -1, back: 1.5, hold: [-0.5, 0.5, 0.5, 0.5] },
] as const;

/**
 * Spectacles standing open on the lower edge of their rims, the back of the front at `Z` zero
 * and a hinged temple back from each end of it.
 */
export function declareSpectaclesPart(
  params: AutoMovieArchetypeSpectacles.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSpectacles.REFERENCE = SPECTACLES_REFERENCE;
  const reading: typeof AutoMovieArchetypeSpectacles.READING_REFERENCE = SPECTACLES_READING_REFERENCE;
  const colors = { ...SPECTACLES_COLORS, ...params.colors };
  const { spectacles } = WORN_PROP_DRAW_BANDS;
  const low: Measure | undefined =
    params.lensHeight ?? (params.style === "reading" ? reading.lensHeight : undefined);
  const { size, kg } = ownSizes(
    {
      width: reference.width,
      thickness: reference.thickness,
      mass: reference.mass,
      depth: publishedSize(spectacles.depth!),
      height: publishedSize(spectacles.height!),
      bridge: publishedSize(spectacles.bridge!),
    },
    params,
    [
      params.lensHeight,
      params.templeBend,
      params.templeHeight,
      params.tipHeight,
      params.templeCut,
      params.padHeight,
    ],
  );
  const { width, height, depth, thickness, bridge } = size;
  const half: Measure = times(0.5, thickness);
  const middle: Measure = times(0.5, height);
  const lensHeight: Measure = low ?? less(height, times(2, thickness));
  const bend: Measure = params.templeBend ?? times(0.65, depth);
  const hold: Measure = params.templeHold ?? times(0.6, bend);
  const cut: Measure = params.templeCut ?? times(0.2, thickness);
  const line: Measure = params.templeHeight ?? times(0.7, height);
  const tip: Measure = params.tipHeight ?? times(0.3, height);
  const nose: Measure = params.noseHeight ?? times(0.4, height);
  const pad: Measure = times(0.5, params.padHeight ?? times(2, thickness));
  const halfRim: Measure = times(0.25, less(width, bridge));
  const rimX: Measure = plus(times(0.5, bridge), halfRim);
  const templeX: Measure = less(times(0.5, width), half);
  const frame = { matter: "plastic", color: colors.frame, kgPerM3: ACETATE } as const;
  const [rim, lens] = [
    [halfRim, middle],
    [less(halfRim, thickness), times(0.5, lensHeight)],
  ].map(([across, up]) => ({
    outline: cutOutline([across!, up!], thickness).map(([x, y]) => ({ x, y })),
  }));

  const pieces: Record<string, IObjectPart.IPiece> = {
    bridge: rodPiece(half, bridge, {
      ...frame,
      at: [0, middle, half],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    grip: bodyGrip([0, middle, half], "x+z", bridge, half, { matter: "plastic" }),
    wear: {
      at: [0, nose, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "point" },
      matter: "plastic",
    },
    bridgePush: {
      at: [0, middle, thickness],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "rectangle", width: bridge, depth: thickness },
      matter: "plastic",
    },
  };
  for (const { name, own, sign, back, hold: turn } of SIDES) {
    const x: Measure = times(sign, templeX);
    const hinge: Measure = times(scaled<never>(-1, back), thickness);
    const temple: string = `${name}Temple`;
    const front: IObjectPart.Point = [times(sign, rimX), middle, half];
    pieces[`${name}Rim`] = cutPiece(rim!.outline, thickness, {
      ...frame,
      at: front,
      holes: [lens!.outline],
    });
    pieces[`lens${own}`] = cutPiece(lens!.outline, half, { matter: "glass", color: colors.lens, at: front });
    pieces[`${name}NosePad`] = {
      matter: "rubber",
      color: colors.pads,
      shape: { type: "ellipsoid", radii: { x: half, y: pad, z: half } },
      at: [times(sign, plus(times(0.5, bridge), half)), nose, times(-1, half)],
    };
    pieces[`${temple}End`] = rodPiece(half, times(back, thickness), {
      ...frame,
      at: [x, line, times(0.5, hinge)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
    pieces[temple] = {
      ...frame,
      shape: {
        type: "loft",
        outer: ([[hinge, line], [times(-1, bend), line], [times(-1, depth), tip]] as const).map(
          ([z, y]) => chamferedSection<string>("xy", z, half, half, cut, { x, other: y }),
        ),
      },
      on: temple,
    };
    moves[temple] = {
      type: "hinge",
      range: [0, 90],
      at: [x, line, hinge],
      turn: sign === 1 ? OBJECT_TURNS.IDENTITY : OBJECT_TURNS.Y_TO_NEG_Y,
    };
    sites[`${name}RimGrip`] = bodyGrip(
      [times(scaled<never>(0.5, sign), width), middle, half],
      sign === 1 ? "y+x" : "y-x",
      lensHeight,
      half,
      { matter: "plastic" },
    );
    const held = (y: Measure, z: Measure, length: Measure): IObjectPart.ISite => ({
      at: [x, y, z],
      turn,
      surface: { type: "span", length, radius: half },
      matter: "plastic",
      on: temple,
    });
    sites[`${temple}Grip`] = held(line, times(-1, hold), times(2, less(bend, hold)));
    sites[`${temple}Tip`] = held(tip, times(-1, depth), thickness);
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, PROP_DETAILS.spectacles),
    moves,
    sites,
    rig: {
      symmetries: sidesAlike(
        ["RimGrip", "TempleGrip", "TempleTip", "Temple"].map((id) => [`left${id}`, `right${id}`]),
      ),
    },
  });
}
