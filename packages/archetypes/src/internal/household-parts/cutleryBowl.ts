import { difference } from "../authored-measures/difference";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";

type Measure = IObjectPart.Measure;

/**
 * The round hollow bowl of a spoon or a ladle, open toward `+Z`, with its working face.
 *
 * @param middle The height of its middle, whose rim lies in the plane of the handle's axis.
 * @param bowl Its outer radius, its depth and its sheet, metres.
 */
export function cutleryBowl(
  middle: Measure,
  bowl: { readonly radius: Measure; readonly depth: Measure; readonly sheet: Measure },
): Record<"piece", IObjectPart.IPiece> & Record<"face", IObjectPart.ISite> {
  const { radius, depth, sheet } = bowl;
  const inner: Measure = difference<string>(radius, sheet);
  const hollow: Measure = difference<string>(depth, sheet);
  return {
    piece: {
      matter: "steel",
      at: [0, middle, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      shape: {
        type: "ring",
        profile: [
          { center: { x: 0, y: 0 }, radii: { x: radius, y: depth }, from: -90, to: 0, segments: 6 },
          { center: { x: 0, y: 0 }, radii: { x: inner, y: hollow }, from: 0, to: -90, segments: 6 },
        ],
      },
    },
    face: {
      at: [0, middle, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: inner },
      matter: "steel",
    },
  };
}
