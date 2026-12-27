import { MEASURE } from "../authored-measures/MEASURE";
import { BORE_CONE } from "../firearm-geometry/BORE_CONE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * The barrel of a muzzle-loader toward `+Z`, closed behind its bore, which ends in a cone.
 *
 * @param barrel The bore's width, the wall round it, the closed `plug` behind it and the whole
 *   length, metres, with the height of its line and the place of its rear end.
 * @returns The piece with its outer radius, the bore's radius and the place along `Z` where the
 *   bore has its full width.
 */
export function boredBarrel(barrel: {
  readonly calibre: Measure;
  readonly wall: Measure;
  readonly plug: Measure;
  readonly length: Measure;
  readonly y: Measure;
  readonly z: Measure;
}): {
  readonly piece: IObjectPart.IPiece;
  readonly outer: Measure;
  readonly bore: Measure;
  readonly bottom: Measure;
} {
  const bore: Measure = times(0.5, barrel.calibre);
  const outer: Measure = plus(bore, barrel.wall);
  const open: Measure = plus(barrel.plug, times(BORE_CONE, barrel.calibre));
  return {
    piece: turnedPiece(
      [
        { y: 0, radius: outer },
        { y: barrel.plug, radius: outer },
        { y: open, radius: outer, bore },
        { y: barrel.length, radius: outer, bore },
      ],
      { matter: "steel", at: [0, barrel.y, barrel.z], turn: OBJECT_TURNS.Y_TO_POS_Z },
    ),
    outer,
    bore,
    bottom: plus(barrel.z, open),
  };
}
