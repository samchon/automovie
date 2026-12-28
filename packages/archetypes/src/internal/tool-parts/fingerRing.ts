import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { turnedPiece } from "../object-parts/turnedPiece";

/**
 * A level ring behind the end of a shank, open for a finger.
 *
 * @param mount The front of its rim, where the shank ends.
 * @param on The move that carries it, if any.
 */
export function fingerRing(
  params: Omit<AutoMovieArchetypeShear.IRingHandleParams, "kg">,
  mount: IObjectPart.Point,
  on?: string,
): { readonly piece: IObjectPart.IPiece; readonly site: IObjectPart.ISite } {
  const { ringBore, rimWidth, rimHeight = rimWidth, matter = "steel" } = params;
  const bore: IObjectPart.Measure = scaled<string>(0.5, ringBore);
  const radius: IObjectPart.Measure = sum<string>(bore, rimWidth);
  const placed: IObjectPart.IPlaced = {
    at: [mount[0], mount[1], difference<string>(mount[2], radius)],
    ...(on !== undefined ? { on } : {}),
  };
  return {
    piece: turnedPiece(
      [
        { y: scaled<string>(-0.5, rimHeight), radius, bore },
        { y: scaled<string>(0.5, rimHeight), radius, bore },
      ],
      { matter, ...placed },
    ),
    site: {
      ...placed,
      turn: OBJECT_TURNS.X_TO_POS_Z,
      surface: { type: "round", radius: bore, thickness: rimWidth },
      matter: params.gripMatter ?? matter,
      ...(params.holds !== undefined ? { holds: params.holds } : {}),
    },
  };
}
