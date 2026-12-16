import type {
  IAutoMovieArchetypeError,
  IAutoMovieError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import { cutShirtSide } from "./cutShirtSide";
import { shirtError } from "./shirtError";
import { shirtSeam } from "./shirtSeam";

/** Check shared landmarks before cutting either sleeve. */
export function draftShirt(p: Shirt.IParams): IAutoMovieResult<Shirt.IDraft, IAutoMovieError, null> {
  const errors: IAutoMovieArchetypeError[] = [];
  for (const key of ["torso", "depth", "scoop", "halfNeck", "frontDrop", "backDrop", "placket", "band"] as const)
    if (!(Number.isFinite(p[key]) && p[key] > 0))
      errors.push(shirtError(key, p[key], "a finite positive length"));
  if (!Number.isFinite(p.hemHeight))
    errors.push(shirtError("hemHeight", p.hemHeight, "a finite height"));
  if (!(Number.isFinite(p.density) && p.density > 0))
    errors.push(shirtError("density", p.density, "finite positive fabric mass per area"));
  const resolved: boolean = Number.isInteger(p.segments) && p.segments >= 2 && p.segments <= 4096;
  if (!resolved)
    errors.push(shirtError("segments", p.segments, "2 to 4096 segments per curve"));
  // Two half-rims with N chords each. The inradius is the circumradius
  // times the cosine of half the angle subtended by one chord.
  const clearance: number = resolved ? Math.cos(Math.PI / (2 * p.segments)) : 1;
  if (p.placket >= p.halfNeck)
    errors.push(shirtError("placket", p.placket, "a facing narrower than half the neck"));
  if (p.depth >= p.torso)
    errors.push(shirtError("depth", p.depth, "an armhole above the hem"));
  for (const key of ["frontDrop", "backDrop"] as const)
    if (p[key] >= p.depth)
      errors.push(shirtError(key, p[key], "a neck above the armhole base"));
  for (const [i, y] of p.stations.entries())
    if (!(y > (p.stations[i - 1] ?? 0) && y < p.torso - p.frontDrop))
      errors.push(shirtError(`stations[${i}]`, y, "an increasing height inside the facing"));
  for (const side of ["left", "right"] as const) {
    const s: Shirt.ISide | undefined = p[side];
    if (!s) continue;
    for (const key of ["chest", "shoulder", "arm", "length", "passage", "cuff"] as const)
      if (!(Number.isFinite(s[key]) && s[key] > 0))
        errors.push(shirtError(`${side}.${key}`, s[key], "a finite positive length"));
    if (!(Number.isFinite(s.ease) && s.ease >= 0))
      errors.push(shirtError(`${side}.ease`, s.ease, "finite nonnegative ease"));
    if (s.cuff * clearance < s.passage)
      errors.push(shirtError(`${side}.cuff`, s.cuff, "a wider cuff or more segments to clear the passing section"));
    if (s.shoulder <= p.halfNeck || (s.chest + s.shoulder) / 2 - p.scoop <= p.halfNeck)
      errors.push(shirtError(`${side}.shoulder`, s.shoulder, "an armhole outside the neck"));
  }
  if (errors.length) return { success: false, value: null, errors };
  const panels: IAutoMovieGarmentPanel[] = [];
  const seams: IAutoMovieGarmentSeam[] = [shirtSeam("back", "left.back", "right.back", "centre")];
  for (const side of ["left", "right"] as const) {
    const error: IAutoMovieArchetypeError | null = cutShirtSide(p, side, panels, seams);
    if (error) errors.push(error);
  }
  if (errors.length) return { success: false, value: null, errors };
  const pattern: IAutoMovieGarmentPattern = { panels };
  const checked = AutoMovieArchetypePattern.validate(pattern);
  if (!checked.success) return { success: false, value: null, errors: checked.errors };
  const closures: IAutoMovieGarmentClosure[] = p.stations.map((y: number, i: number) => ({
    id: `placket.${i}`,
    left: { panel: "left.placket", point: { x: 0, y } },
    right: { panel: "right.placket", point: { x: 0, y } },
  }));
  return { success: true, value: { pattern, seams, closures } };
}
