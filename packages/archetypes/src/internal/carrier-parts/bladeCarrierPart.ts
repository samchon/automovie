import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { sleevePieces } from "./sleevePieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Estimated density of a throat, a millimetre of steel over the body, kg/m³. */
const THROAT: number = 1700;

/**
 * A scabbard or a sheath on its closed tip at the origin, its mouth on top and the blade's flats
 * toward `X`: a hollow body under the lipped metal throat, one slot running down through both.
 *
 * @param matter What its body is made of.
 */
export function bladeCarrierPart(
  size: Readonly<
    Record<"length" | "width" | "thickness" | "wall" | "throat" | "throatLip", Measure>
  >,
  matter: IObjectPart.Matter,
): IObjectPart {
  const { length, width, thickness, wall, throat, throatLip } = size;
  const body: Measure = less(length, throat);
  const inner = {
    x: less(thickness, times(2, wall)),
    z: less(width, times(2, wall)),
  };
  const lipped: Measure = plus(thickness, throatLip);
  const held: Measure = less(length, times(0.5, throat));
  return {
    pieces: {
      ...sleevePieces(
        "wall",
        "y",
        { at: [0, times(0.5, body), 0], size: [thickness, body, width] },
        wall,
        { matter },
      ),
      tip: boxPiece([inner.x, wall, inner.z], { matter, at: [0, times(0.5, wall), 0] }),
      ...sleevePieces(
        "throat",
        "y",
        { at: [0, held, 0], size: [lipped, throat, plus(width, throatLip)] },
        // The blade's slot runs on through the lipped metal.
        plus(wall, times(0.5, throatLip)),
        { matter: "steel", kgPerM3: THROAT },
      ),
    },
    sites: {
      mouth: {
        at: [0, length, 0],
        surface: { type: "rectangle", width: inner.x, depth: inner.z },
      },
      belt: {
        at: [times(-0.5, lipped), held, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: plus(width, throatLip), depth: throat },
        matter: "steel",
      },
    },
  };
}
