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
import type { IShirtDraft } from "./IShirtDraft";
import type { IShirtSide } from "./IShirtSide";
import { cutShirtSide } from "./cutShirtSide";
import { measureShirtSide } from "./measureShirtSide";
import { shirtError } from "./shirtError";
import { shirtSeam } from "./shirtSeam";

/** Check shared landmarks before cutting either sleeve. */
export function draftShirt(
  p: Shirt.IParams,
): IAutoMovieResult<IShirtDraft, IAutoMovieError, null> {
  const errors: IAutoMovieArchetypeError[] = [];
  for (
    const key of
    ["torso", "depth", "scoop", "halfNeck", "frontDrop", "backDrop", "placket", "band"] as const
  )
    if (!(Number.isFinite(p[key]) && p[key] > 0))
      errors.push(shirtError(key, p[key], "a finite positive length"));
  if (!Number.isFinite(p.hemHeight))
    errors.push(shirtError("hemHeight", p.hemHeight, "a finite height"));
  if (!(Number.isFinite(p.density) && p.density > 0))
    errors.push(shirtError("density", p.density, "finite positive fabric mass per area"));
  const resolved: boolean = Number.isInteger(p.segments) &&
    p.segments >= 2 &&
    p.segments <= 4096;
  if (!resolved)
    errors.push(shirtError("segments", p.segments, "2 to 4096 segments per curve"));
  for (
    const name of
    ["frontLeft", "frontRight", "backLeft", "backRight"] as const
  ) {
    for (const level of ["chest", "hip"] as const)
      if (!(Number.isFinite(p[level][name]) && p[level][name] > 0))
        errors.push(shirtError(`${level}.${name}`, p[level][name], "a finite positive skin arc"));
    for (const ease of ["chestEase", "hipEase"] as const)
      if (!Number.isFinite(p[ease][name]))
        errors.push(shirtError(`${ease}.${name}`, p[ease][name], "finite signed ease"));
  }
  const pit: number = p.torso - p.depth;
  for (const [i, { drop, arcs, ease }] of p.levels.entries()) {
    if (
      !(Number.isFinite(drop) &&
      drop > (p.levels[i -
      1]?.drop ??
      0) &&
      !(pit > 0 &&
      drop >= pit))
    )
      errors.push(shirtError(`levels[${i}].drop`, drop, "an increasing drop between the armhole base and the hem"));
    for (
      const name of
      ["frontLeft", "frontRight", "backLeft", "backRight"] as const
    ) {
      if (!(Number.isFinite(arcs[name]) && arcs[name] > 0))
        errors.push(shirtError(`levels[${i}].arcs.${name}`, arcs[name], "a finite positive skin arc"));
      if (!Number.isFinite(ease[name]))
        errors.push(shirtError(`levels[${i}].ease.${name}`, ease[name], "finite signed ease"));
    }
  }
  for (const key of ["seam", "neck", "hem", "cuff"] as const)
    if (!(Number.isFinite(p.allowance[key]) && p.allowance[key] >= 0))
      errors.push(shirtError(`allowance.${key}`, p.allowance[key], "a finite nonnegative allowance"));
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
    for (const key of ["shoulder", "arm", "length", "passage", "cuff"] as const)
      if (!(Number.isFinite(s[key]) && s[key] > 0))
        errors.push(shirtError(`${side}.${key}`, s[key], "a finite positive length"));
    if (!(Number.isFinite(s.ease) && s.ease >= 0))
      errors.push(shirtError(`${side}.ease`, s.ease, "finite nonnegative ease"));
    if (s.shoulder <= p.halfNeck)
      errors.push(shirtError(`${side}.shoulder`, s.shoulder, "an armhole outside the neck"));
  }
  if (errors.length) return { success: false, value: null, errors };
  const sides: IShirtSide[] = [];
  for (const side of ["left", "right"] as const) {
    const measured: IShirtSide | IAutoMovieArchetypeError = measureShirtSide(
      p,
      side,
    );
    if (!("rise" in measured)) {
      errors.push(measured);
      continue;
    }
    sides.push(measured);
    // Two half rims with N chords each. A chord's distance from the axis
    // is the radius times the cosine of half the angle it subtends, and
    // the wider half subtends the larger angle.
    const s: Shirt.ISide = p[side] ?? p.left;
    const half: number = Math.max(measured.cuff.front, measured.cuff.back) /
      s.cuff;
    if (s.cuff * Math.cos(Math.PI * half / p.segments) < s.passage)
      errors.push(shirtError(`${side}.cuff`, s.cuff, "a wider cuff or more segments to clear the passing section"));
  }
  if (errors.length) return { success: false, value: null, errors };
  const panels: IAutoMovieGarmentPanel[] = [];
  const seams: IAutoMovieGarmentSeam[] = [
    shirtSeam("back", "left.back", "right.back", "centre"),
  ];
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const error: IAutoMovieArchetypeError | null = cutShirtSide(
      p,
      side,
      sides[i]!,
      panels,
      seams,
    );
    if (error) errors.push(error);
  }
  if (errors.length) return { success: false, value: null, errors };
  const pattern: IAutoMovieGarmentPattern = { panels };
  const checked = AutoMovieArchetypePattern.validate(pattern);
  if (!checked.success)
    return { success: false, value: null, errors: checked.errors };
  const closures: IAutoMovieGarmentClosure[] = p.stations.map(
    (y: number, i: number) => ({
      id: `placket.${i}`,
      left: { panel: "left.placket", point: { x: 0, y } },
      right: { panel: "right.placket", point: { x: 0, y } },
    }),
  );
  return {
    success: true,
    value: { pattern, seams, closures, sides: [sides[0]!, sides[1]!] },
  };
}
