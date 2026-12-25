import {
  type AutoMovieGeometryLoftAssembly,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanNose } from "@automovie/interface";

import { limitHumanOffset } from "../limitHumanOffset";
import type { IHumanHead } from "./IHumanHead";
import { betweenHumanPoints } from "./betweenHumanPoints";

/** Finest cell and skin-slope span as shares of the narrower nostril opening axis (0.5 mm at 6 mm breadth). */
const DETAIL_SHARE: number = 0.5 / 6;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.35, 0.65];
const SPAN_BOUNDS: readonly [min: number, max: number] = [0.3, 0.7];
const POINTS: number = 40;
/**
 * The opening where the person states none: its middle as a share of the wing's
 * distance from the midline, its length and its breadth as shares of the nose's
 * width. Its front end turns to the midline by an angle in degrees. The middle
 * lies this share of the way from the wing to the tip.
 * ESTIMATE: read on one woman.
 */
const MIDDLE: number = 0.406;
const LONG: number = 0.27;
const WIDE: number = 0.17;
const TURN: number = 23.9;
const AHEAD: number = 0.47;
/**
 * The passage widens inside the wing and closes in a dome. Each sketch lies this
 * share of the wing's distance in from the opening, with this size against it.
 */
const PASSAGE: readonly (readonly [deep: number, size: number])[] = [[0.12, 1], [0.32, 1.16], [0.52, 0.8]];
const DOME: number = 0.66;
/** Before the skin the cutter narrows to this size at this share of the wing's distance, so it touches nothing but the opening. */
const BEFORE: readonly [out: number, size: number] = [0.16, 0.8];
/**
 * Nostril base tilt relative to the Frankfort horizontal: the anatomical nasal
 * sill and columellar base slope gently upward (~10–15°), far shallower than
 * the subnasale-to-pronasale tip chord (35–47°), so nostrils face downward
 * rather than forward (Farkas 1994).
 */
const SILL_TILT_SHARE: number = 0.35;
const MAX_SILL_TILT: number = 15 * Math.PI / 180;
/** Halvings of the way on which the skin is looked for. */
const ROUNDS: number = 24;

/**
 * Draw the passage of the left nostril. Its opening is an ellipse laid on the
 * skin under the nose, square to the columella. Where the skin leans over the
 * opening, the wall goes in square to it, so the rim of the wing keeps its body.
 * Behind, the upper lip runs on over the sill into the nose.
 */
export function drawHumanNostril(
  { front, landmarks: { alare, pronasale, subnasale } }: Pick<IHumanHead, "front" | "landmarks">, nose: IAutoMovieHumanNose,
): AutoMovieGeometryLoftAssembly.ISketch {
  const wing: number = alare[0];
  const { nostrilLength: length = LONG * nose.width, nostrilBreadth: breadth = WIDE * nose.width }: IAutoMovieHumanNose = nose;
  const opening: number = Math.min(length, breadth);
  const detail: number = Math.max(DETAIL_BOUNDS[0], Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * opening));
  const span: number = Math.max(SPAN_BOUNDS[0], Math.min(SPAN_BOUNDS[1], DETAIL_SHARE * opening));
  const turned: number = (nose.nostrilAngle ?? TURN) * Math.PI / 180;
  const rawTilt: number = AutoMovieGeometryMath.atan2(pronasale[1] - subnasale[1], Math.max(1e-3, pronasale[2] - subnasale[2]));
  const sillTilt: number = Math.max(-MAX_SILL_TILT, Math.min(MAX_SILL_TILT, SILL_TILT_SHARE * rawTilt));
  const columella: AutoMovieVector3Tuple = [0, AutoMovieGeometryMath.sin(sillTilt), AutoMovieGeometryMath.cos(sillTilt)];
  /** Way out of the nose, square to the nasal sill plane. */
  const out: AutoMovieVector3Tuple = [0, -columella[2], columella[1]];
  const lay = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    let [low, high]: [number, number] = [-wing, wing];
    for (let i: number = 0; i < ROUNDS; ++i) {
      const half: number = (low + high) / 2;
      const [x, y, z] = V.add(point, V.scale(out, half));
      if (z > front(x, y)) high = half;
      else low = half;
    }
    return V.add(point, V.scale(out, (low + high) / 2));
  };
  const middle: AutoMovieVector3Tuple = lay([MIDDLE * wing, subnasale[1], alare[2] + AHEAD * (pronasale[2] - alare[2])]);
  const [sinTurned, cosTurned]: [number, number] = [AutoMovieGeometryMath.sin(turned), AutoMovieGeometryMath.cos(turned)];
  const along: AutoMovieVector3Tuple = V.add([-sinTurned, 0, 0], V.scale(columella, cosTurned));
  const across: AutoMovieVector3Tuple = V.add([cosTurned, 0, 0], V.scale(columella, sinTurned));
  const rim: readonly AutoMovieVector3Tuple[] = Array.from({ length: POINTS }, (_, i) => {
    const turn: number = 2 * Math.PI * i / POINTS;
    return lay(V.combine([[1, middle], [length / 2 * AutoMovieGeometryMath.cos(turn), along], [breadth / 2 * AutoMovieGeometryMath.sin(turn), across]]));
  });
  const inward: readonly AutoMovieVector3Tuple[] = rim.map(([x, y, z]) => {
    const skin: AutoMovieVector3Tuple = V.unit([
      (front(x - span, y) - front(x + span, y)) / (2 * span), (front(x, y - span) - front(x, y + span)) / (2 * span), 1,
    ])!;
    const away: AutoMovieVector3Tuple = V.unit(V.sub([x, y, z], middle)) ?? along;
    const lean: number = Math.max(0, V.dot(skin, away));
    return V.unit(V.combine([[lean - 1, out], [-lean, skin]])) ?? V.scale(out, -1);
  });
  const row = (deep: number, size: number): AutoMovieVector3Tuple[] => {
    const centre: AutoMovieVector3Tuple = V.sub(middle, V.scale(out, deep * wing));
    const [own, ...beside] = [0, 1, POINTS - 1].map((step) => (i: number) => {
      const k: number = (i + step) % POINTS;
      return { at: rim[k]!, out: V.scale(inward[k]!, -Math.sign(deep)) };
    });
    return rim.map((point, i) => {
      const way: number = limitHumanOffset(own!(i), beside.map((other) => other(i)), Math.abs(deep) * wing);
      return betweenHumanPoints(centre, V.sub(point, V.scale(own!(i).out, way)), size);
    });
  };
  return {
    detail, start: V.add(middle, V.scale(out, 1.5 * BEFORE[0] * wing)), end: V.sub(middle, V.scale(out, DOME * wing)),
    rows: [row(-BEFORE[0], BEFORE[1]), [...rim], ...PASSAGE.map(([deep, size]) => row(deep, size))],
  };
}
