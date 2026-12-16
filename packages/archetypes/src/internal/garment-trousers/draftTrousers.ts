import type {
  IAutoMovieError,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserDraft } from "./ITrouserDraft";
import type { ITrouserPanel } from "./ITrouserPanel";
import { trouserError } from "./trouserError";
import { trouserPanel } from "./trouserPanel";

export function draftTrousers(p: Trousers.IParams): IAutoMovieResult<ITrouserDraft, IAutoMovieError, null> {
  const errors: IAutoMovieError[] = [];
  if (p.density !== undefined && !(p.density > 0 && Number.isFinite(p.density)))
    errors.push(trouserError("density", p.density, "Use positive finite kilograms per square metre."));
  for (const key of ["waist", "seat", "rise", "depth", "band"] as const)
    if (!(Number.isFinite(p[key]) && p[key] > 0))
      errors.push(trouserError(key, p[key], "Use a positive finite measurement."));
  if (!(p.seatEase >= 0 && Number.isFinite(p.seatEase)))
    errors.push(trouserError("seatEase", p.seatEase, "The seat must enclose the measured girth."));
  if (!(p.frontShare > 0 && p.frontShare < 1))
    errors.push(trouserError("frontShare", p.frontShare, "Both crotch curves need a positive extension."));
  if (!(Number.isInteger(p.segments) && p.segments >= 4 && p.segments <= 64))
    errors.push(trouserError("segments", p.segments, "Use 4 to 64 segments per half leg."));
  if ([p.band, p.depth, p.rise].every((v: number): boolean => v > 0 && Number.isFinite(v)) &&
      !(p.band < p.depth && p.depth < p.rise))
    errors.push(trouserError("depth", p.depth, "Place the full seat between the waistband and the fork."));
  for (const side of ["left", "right"] as const) {
    const leg: Trousers.ILeg = p[side];
    for (const key of ["thigh", "inseam", "knee", "ease"] as const)
      if (!(Number.isFinite(leg[key]) && leg[key] > 0))
        errors.push(trouserError(`${side}.${key}`, leg[key], "Use a positive finite measurement."));
  }
  if (errors.length) return { success: false, value: null, errors };
  // Each side uses its own leg tape, but the same extensions on the two
  // fronts and on the two backs make the centre seams agree exactly.
  const seat: number = p.seat + p.seatEase;
  const left: number = p.left.thigh + p.left.ease;
  const right: number = p.right.thigh + p.right.ease;
  const extension: number = (left + right - seat) / 2;
  if (!(Number.isFinite(extension) && extension > 0 && Math.min(left, right) > extension))
    return { success: false, value: null, errors: [trouserError("seat", seat, "Leave material for two positive seat arcs and a fork between the legs.")] };
  const quarters: ITrouserPanel[] = [];
  const seams: IAutoMovieGarmentSeam[] = [];
  function join(id: string, edge: string, a: string, b: string): void {
    seams.push({ id, a: [{ panel: a, edge, from: 0, to: 1 }], b: [{ panel: b, edge, from: 1, to: 0 }] });
  }
  for (const side of ["left", "right"] as const) {
    const girth: number = side === "left" ? left : right;
    for (const face of [1, -1] as const)
      quarters.push(trouserPanel(p, side, face, (girth - extension) / 2, extension));
    for (const edge of ["inseam", "outseam"])
      join(`${side}.${edge}`, edge, side + "Front", side + "Back");
  }
  for (const face of ["Front", "Back"])
    join(face + "Rise", "rise", "left" + face, "right" + face);
  const pattern: IAutoMovieGarmentPattern = {
    panels: quarters.map(({ id, grain, edges }) => ({ id, grain, edges })),
  };
  const checked: ReturnType<typeof AutoMovieArchetypePattern.validate> = AutoMovieArchetypePattern.validate(pattern);
  return checked.success ? { success: true, value: { pattern, seams, quarters } } : checked;
}
