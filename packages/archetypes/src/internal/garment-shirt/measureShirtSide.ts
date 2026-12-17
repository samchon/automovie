import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import type { IShirtSide } from "./IShirtSide";
import { shirtError } from "./shirtError";

/**
 * Resolve one side's torso and sleeve widths from its own arcs.
 *
 * The side seam keeps the chest quadrant boundary and moves by s at each
 * lower level, so each face runs arc ± s - chest horizontally to the chest.
 * Equal runs give 2s as the difference of the unshifted runs, so every
 * segment between consecutive levels agrees as well.
 *
 * Each cap reflects its armhole chord c onto (w, -rise). A common rise
 * with w_f + w_b = A gives w_f² - w_b² = c_f² - c_b², hence
 * w_f = (A + (c_f² - c_b²) / A) / 2. Cuff halves keep both inner sleeve
 * runs at (A - cuff) / 2.
 */
export function measureShirtSide(
  p: Shirt.IParams,
  side: "left" | "right",
): IShirtSide | IAutoMovieArchetypeError {
  const s: Shirt.ISide = p[side] ?? p.left;
  const front = side === "left" ? "frontLeft" : "frontRight";
  const back = side === "left" ? "backLeft" : "backRight";
  const chest: IShirtSide.IFaces = {
    front: p.chest[front] + p.chestEase[front],
    back: p.chest[back] + p.chestEase[back],
  };
  const hip: IShirtSide.IFaces = {
    front: p.hip[front] + p.hipEase[front],
    back: p.hip[back] + p.hipEase[back],
  };
  if (!(chest.front > p.placket && chest.back > 0))
    return shirtError(`chestEase.${chest.front > p.placket ? back : front}`, chest, "a chest arc wider than the facing");
  function level(
    path: string,
    ease: string,
    arcs: IShirtSide.IFaces,
  ): IShirtSide.IFaces | IAutoMovieArchetypeError {
    if (!(arcs.front > 0 && arcs.back > 0))
      return shirtError(`${ease}.${arcs.front > 0 ? back : front}`, arcs, "a positive finished arc");
    const shift: number = ((arcs.back -
      chest.back) -
      (arcs.front -
      chest.front)) /
      2;
    const widths: IShirtSide.IFaces = {
      front: arcs.front + shift,
      back: arcs.back - shift,
    };
    return widths.front > p.placket && widths.back > 0
      ? widths
      : shirtError(
          `${path}.${widths.front > p.placket ? back : front}`,
          widths,
          "a quarter left after equalising both side seams",
        );
  }
  const hem: IShirtSide.IFaces | IAutoMovieArchetypeError = level(
    "hip",
    "hipEase",
    hip,
  );
  if (!("front" in hem)) return hem;
  // Upward from the hem, so the side seam runs in increasing height.
  const levels: IShirtSide.ILevel[] = [];
  for (let i: number = p.levels.length - 1; i >= 0; --i) {
    const { drop, arcs, ease } = p.levels[i]!;
    const widths: IShirtSide.IFaces | IAutoMovieArchetypeError = level(
      `levels[${i}].arcs`,
      `levels[${i}].ease`,
      {
        front: arcs[front] + ease[front],
        back: arcs[back] + ease[back],
      },
    );
    if (!("front" in widths)) return widths;
    levels.push({ height: p.torso - p.depth - drop, ...widths });
  }
  for (const face of ["front", "back"] as const)
    if ((chest[face] + s.shoulder) / 2 - p.scoop <= p.halfNeck)
      return shirtError(`${side}.shoulder`, s.shoulder, "an armhole outside the neck");
  const chord = (face: "front" | "back"): number => Math.hypot(
    chest[face] - s.shoulder,
    p.depth,
  );
  const total: number = s.arm + s.ease;
  const sleeveFront: number = (total +
    (chord("front") ** 2 -
    chord("back") ** 2) / total) /
    2;
  const sleeve: IShirtSide.IFaces = {
    front: sleeveFront,
    back: total - sleeveFront,
  };
  if (
    !(sleeve.front > 0 &&
    sleeve.back > 0 &&
    sleeve.front < chord("front") &&
    sleeve.back < chord("back"))
  )
    return shirtError(`${side}.ease`, s.ease, "a half sleeve narrower than its armhole chord");
  const rise: number = Math.sqrt(
    (chord("front") - sleeve.front) * (chord("front") + sleeve.front),
  );
  const take: number = (total - s.cuff) / 2;
  const cuff: IShirtSide.IFaces = {
    front: sleeve.front - take,
    back: sleeve.back - take,
  };
  if (!(cuff.front > 0 && cuff.back > 0))
    return shirtError(`${side}.cuff`, s.cuff, "a cuff wide enough for both sleeve halves");
  return { chest, hem, levels, sleeve, cuff, rise };
}
