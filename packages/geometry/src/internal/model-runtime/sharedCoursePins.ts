import { asinBinary64, atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import type { ICoursePin } from "./ICoursePin";
import { courseSeat } from "./courseSeat";
import type { prepareCourseLine } from "./prepareCourseLine";

/**
 * Seat the pins of a chain of rigid links on its track.
 *
 * Each pin is the first forward intersection of the track and a circle about the previous pin.
 *
 * @returns Takes the travel of the first rear pin from half a link before the start, metres, and
 *   the number of links. Gives one pin more than there are links, the first rear one first.
 */
export function sharedCoursePins(
  line: ReturnType<typeof prepareCourseLine>,
  link: number,
): (travel: number, count: number) => readonly ICoursePin[] {
  return (travel, count) => {
    let way: number = travel - link / 2;
    let back: IOnPath = line.placeAt(way);
    const pins: ICoursePin[] = [{ ...back, way }];
    for (let i: number = 0; i < count; ++i) {
      const next: number = advance(way, back);
      const front: IOnPath = line.placeAt(next);
      if (next <= way ||
        Math.abs(hypotBinary64(front.x - back.x, front.z - back.z) - link) > courseSeat(link))
        throw new RangeError("The next pin cannot be seated at the stated link length");
      pins.push({ ...front, way: next });
      back = front;
      way = next;
    }
    return pins;
  };

  function advance(way: number, back: IOnPath): number {
    // The path continues straight before its start and beyond its end.
    if (way >= line.way || way + link <= 0) return way + link;
    let from: number = Math.max(0, way);
    for (;;) {
      const piece = line.pieceAt(from);
      const end: number = from >= line.way ? Infinity : piece.way + piece.length;
      if (end <= from) throw new RangeError("A path piece has no representable length");
      const point: IOnPath = from === way ? back : line.placeAt(from);
      const dx: number = point.x - back.x;
      const dz: number = point.z - back.z;
      const across: number = dx * point.cosine - dz * point.sine;
      const along: number = dx * point.sine + dz * point.cosine;
      if (from >= line.way || piece.turn === 0) {
        const ratio: number = Math.abs(across) / link;
        const reach: number = link * Math.sqrt(Math.max(0, (1 - ratio) * (1 + ratio))) - along;
        if (from + reach <= end) return from + reach;
      } else {
        // Use the centre of the arc in the starting tangent frame. The pin
        // starts inside the link circle, so the first exit is the positive half-angle.
        const scale: number = Math.max(link, piece.radius);
        const r: number = piece.radius / scale;
        const offset: number = Math.sign(piece.turn) * across / scale;
        const a: number = r + offset;
        const b: number = along / scale;
        const d: number = hypotBinary64(a, b);
        const chord: number = link / scale;
        if (d > 0 && r + d >= chord) {
          // Rationalize d - r to keep a short chord on a wide arc.
          const gap: number = (offset * (2 * r + offset) + b * b) / (d + r);
          const sine: number = Math.sqrt(Math.max(0, (chord - gap) * (chord + gap) / (4 * r * d)));
          const angle: number = 2 * asinBinary64(Math.min(1, sine)) - atan2Binary64(b, a);
          const next: number = from + piece.radius * angle;
          if (next <= end) return next;
        }
      }
      from = end;
    }
  }
}

type IOnPath = ReturnType<ReturnType<typeof prepareCourseLine>["placeAt"]>;
