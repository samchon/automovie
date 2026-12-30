import type { IAutoMovieTransform } from "@automovie/interface";

import { asinBinary64, atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { of } from "../rigid-transforms/transform";
import { prepareAxisAngle } from "../rotation/quaternion";
import type { prepareCourseLine } from "./prepareCourseLine";

/** Each pin is the first forward intersection of the track and a circle about the previous pin. */
export function sharedCourseLinks(
  line: ReturnType<typeof prepareCourseLine>,
  link: number,
): (travel: number, count: number) => readonly IAutoMovieTransform[] {
  const turn = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (travel, count) => {
    let way = travel - link / 2;
    let back = line.placeAt(way);
    const frames: IAutoMovieTransform[] = [];
    for (let i = 0; i < count; ++i) {
      const next = advance(way, back);
      const front = line.placeAt(next);
      const dx = front.x - back.x;
      const dz = front.z - back.z;
      if (next <= way || Math.abs(hypotBinary64(dx, dz) - link) > Math.min(5e-7, link * 1e-4))
        throw new RangeError("The next pin cannot be seated at the stated link length");
      frames.push(of(
        { x: back.x + dx / 2, y: 0, z: back.z + dz / 2 },
        turn(atan2Binary64(dx, dz) * 180 / Math.PI),
      ));
      back = front;
      way = next;
    }
    return frames;
  };

  function advance(way: number, back: ReturnType<typeof line.placeAt>): number {
    // The path continues straight before its start and beyond its end.
    if (way >= line.way || way + link <= 0) return way + link;
    let from = Math.max(0, way);
    for (;;) {
      const piece = line.pieceAt(from);
      const end = from >= line.way ? Infinity : piece.way + piece.length;
      if (end <= from) throw new RangeError("A path piece has no representable length");
      const point = from === way ? back : line.placeAt(from);
      const dx = point.x - back.x;
      const dz = point.z - back.z;
      const across = dx * point.cosine - dz * point.sine;
      const along = dx * point.sine + dz * point.cosine;
      if (from >= line.way || piece.turn === 0) {
        const ratio = Math.abs(across) / link;
        const reach = link * Math.sqrt(Math.max(0, (1 - ratio) * (1 + ratio))) - along;
        if (from + reach <= end) return from + reach;
      } else {
        // Use the centre of the arc in the starting tangent frame. The pin
        // starts inside the link circle, so the first exit is the positive half-angle.
        const scale = Math.max(link, piece.radius);
        const r = piece.radius / scale;
        const offset = Math.sign(piece.turn) * across / scale;
        const a = r + offset;
        const b = along / scale;
        const d = hypotBinary64(a, b);
        const chord = link / scale;
        if (d > 0 && r + d >= chord) {
          // Rationalize d - r to keep a short chord on a wide arc.
          const gap = (offset * (2 * r + offset) + b * b) / (d + r);
          const sine = Math.sqrt(Math.max(0, (chord - gap) * (chord + gap) / (4 * r * d)));
          const angle = 2 * asinBinary64(Math.min(1, sine)) - atan2Binary64(b, a);
          const next = from + piece.radius * angle;
          if (next <= end) return next;
        }
      }
      from = end;
    }
  }
}
