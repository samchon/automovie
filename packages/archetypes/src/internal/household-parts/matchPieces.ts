import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "../tabletop-social-props/TABLETOP_SOCIAL_PROPS_COLORS";

type Measure = IObjectPart.Measure;

/** Densities of a poplar splint and of the dried mass of its head, kilograms per cubic metre. Estimates. */
const DENSITY = { stick: 450, head: 1500 } as const;

/**
 * A match along `+Z`: a square stick and a rounded head on its far end.
 *
 * @param size Its sizes, metres. The length of the stick includes the head.
 * @param profile The head from the stick to its tip.
 * @param colors What differs from the authored colors.
 * @param at Its middle, on its axis.
 * @param on The move that carries it.
 */
export function matchPieces(
  size: Readonly<
    Record<"stickLength" | "stickWidth" | "headLength" | "headDiameter", Measure>
  >,
  profile: readonly AutoMovieArchetypeTabletopSocialProps.IHeadStation[],
  colors: AutoMovieArchetypeTabletopSocialProps.IColored["colors"],
  at: readonly [Measure, Measure],
  on?: string,
): Readonly<Record<"stick" | "head", IObjectPart.IPiece>> {
  const { stickLength, stickWidth, headLength, headDiameter } = size;
  const painted = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...colors };
  const [x, y] = at;
  const carried = { matter: "wood", ...(on !== undefined ? { on } : {}) } as const;
  const [first, second, ...rest] = profile.map(({ along, out }) => ({
    y: scaled<string>(along, headLength),
    radius: scaled<string>(scaled<never>(0.5, out), headDiameter),
  }));
  return {
    stick: {
      ...boxPiece([stickWidth, stickWidth, difference<string>(stickLength, headLength)], {
        ...carried,
        kgPerM3: DENSITY.stick,
        color: painted.stick,
        roughness: SURFACE_ROUGHNESS.sawnWood,
        at: [x, y, scaled<string>(-0.5, headLength)],
      }),
      drawing: PROP_DRESSES.timberZ,
    },
    head: turnedPiece([first!, second!, ...rest], {
      ...carried,
      kgPerM3: DENSITY.head,
      color: painted.head,
      roughness: SURFACE_ROUGHNESS.strikingSurface,
      at: [x, y, difference<string>(scaled<string>(0.5, stickLength), headLength)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
  };
}
