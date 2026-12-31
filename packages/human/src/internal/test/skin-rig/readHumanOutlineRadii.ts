import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Radius in millimetres with which a closed level outline turns at each point, over the three chords beside it, and the least radius of an ellipse as broad and as deep. */
export function readHumanOutlineRadii(row: readonly AutoMovieVector3Tuple[]): { readonly ellipse: number; readonly radii: readonly number[] } {
  const flat = row.map(([left, , ahead]): readonly [number, number] => [left, ahead]);
  const [broad, deep]: number[] = [0, 1].map((axis) => (Math.max(...flat.map((point) => point[axis]!)) - Math.min(...flat.map((point) => point[axis]!))) / 2);
  const chords = flat.map(([left, ahead], i) => {
    const [next, on] = flat[(i + 1) % flat.length]!;
    return { way: AutoMovieGeometryMath.hypot(next - left, on - ahead), turn: AutoMovieGeometryMath.atan2(on - ahead, next - left) * 180 / Math.PI };
  });
  return {
    ellipse: Math.min(broad! * broad! / deep!, deep! * deep! / broad!),
    // From the middle of the chord before the point over the next one to the middle of the third.
    radii: flat.map((_, i) => {
      const [first, over, last] = [-1, 0, 1].map((step) => chords[(i + step + chords.length) % chords.length]!);
      return (first!.way / 2 + over!.way + last!.way / 2) / Math.abs(AutoMovieGeometryMath.shortestDegrees(last!.turn - first!.turn) * Math.PI / 180);
    }),
  };
}
