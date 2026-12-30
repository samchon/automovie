import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";
import type { IBagPartBuild } from "./IBagPartBuild";
import { bagWebbing } from "./bagWebbing";

type Measure = IObjectPart.Measure;

/** The wearer faces `-Z`, so the wearer's left is `-X`. */
const STRAPS = [
  { side: "left", sign: -1, turn: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z },
  { side: "right", sign: 1, turn: OBJECT_TURNS.DOWN_FACING_NEG_Z },
] as const;

/**
 * The two shoulder straps up a bag's back.
 *
 * With a `clearance` they stand off the back on a join at each end and the bag has the places
 * of a wearer: `wear`, the shoulder loops and the openings for the arms. Without one they lie
 * flat on the back.
 */
export function bagStraps(
  { size, build, bar, cord }: IBagPartBuild,
  clearance: Measure | undefined,
): Pick<IObjectPart, "pieces" | "sites"> {
  const low: Measure = scaled<string>(build.straps.low, size.height);
  const high: Measure = scaled<string>(build.straps.high, size.height);
  const middle: Measure = scaled<string>(
    scaled<never>(0.5, sum<never>(build.straps.low, build.straps.high)),
    size.height,
  );
  const length: Measure = difference<string>(high, low);
  const back: Measure = scaled<string>(-0.5, size.depth);
  const stand: Measure = clearance === undefined ? bar : sum<string>(clearance, bar);
  const behind: Measure = difference<string>(back, stand);
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  for (const { side, sign, turn } of STRAPS) {
    const x: Measure = scaled<string>(scaled<never>(scaled<never>(0.5, sign), build.straps.apart), size.width);
    const name = `${side}Strap`;
    const end = (y: Measure): IObjectPart.ISite => ({
      at: [x, y, behind],
      turn: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z,
      surface: { type: "point" },
      matter: "fabric",
    });
    sites[`${name}Low`] = end(low);
    sites[`${name}High`] = end(high);
    const grip = bodyGrip([x, middle, behind], "y-z", length, bar, {
      matter: "fabric",
    });
    if (cord === undefined) {
      pieces[name] = rodPiece(bar, length, { matter: "fabric", at: [x, middle, behind] });
      sites[`${name}Grip`] = grip;
    } else
      pieces[name] = bagWebbing(cord, bar, [[x, low, behind], [x, high, behind]], `${name}Grip`, grip);
    if (clearance === undefined) continue;
    const post: Measure = scaled<string>(build.loops.post, bar);
    for (const [key, y] of [["Low", low], ["High", high]] as const)
      pieces[`${name}${key}Join`] = rodPiece(post, stand, {
        matter: "fabric",
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        at: [x, y, difference<string>(back, scaled<string>(0.5, stand))],
      });
    sites[`${side}ShoulderLoop`] = end(high);
    sites[`${side}StrapMouth`] = {
      at: [x, middle, difference<string>(back, scaled<string>(0.5, clearance))],
      turn,
      surface: {
        type: "rectangle",
        width: difference<string>(length, scaled<string>(2, post)),
        depth: size.width,
      },
      height: clearance,
    };
  }
  if (clearance !== undefined)
    sites["wear"] = {
      at: [0, scaled<string>(0.5, size.height), back],
      turn: OBJECT_TURNS.NEG_X_FACING_NEG_Z,
      surface: { type: "rectangle", width: size.width, depth: size.height },
      matter: "fabric",
    };
  return { pieces, sites };
}
