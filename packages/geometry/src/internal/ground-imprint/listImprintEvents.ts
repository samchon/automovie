import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import type { IImprintEvent } from "./IImprintEvent";
import { movesWithin } from "./movesWithin";

/**
 * Seconds at which a contact is pressed: its start, and then so many that no
 * vertex of the body moves farther than one spacing between two of them. A body
 * that stands still is pressed once. The last event is its leaving.
 *
 * The body is posed only as the events are taken. Besides the event that was taken last, only the two ends
 * of each half of the time that is still open are held.
 */
export function* listImprintEvents(
  contact: AutoMovieGeometryGroundImprint.IContact,
  index: number,
  spacing: number,
): Generator<IImprintEvent, undefined, undefined> {
  interface IPress {
    readonly time: number;
    readonly surface: AutoMovieGeometryGroundImprint.ISurface;
  }
  function read(time: number): IPress {
    return { time, surface: contact.surface(time) };
  }
  const first: IPress = read(contact.start);
  yield { time: first.time, contact: index, surface: first.surface };
  if (contact.end > contact.start) {
    // Explicit stack maintains left-to-right DFS order with invariant:
    // the last emitted press equals `from.surface`.
    const stack: [from: IPress, to: IPress][] = [[first, read(contact.end)]];
    while (stack.length > 0) {
      const [from, to]: [IPress, IPress] = stack.pop()!;
      const sum: number = from.time + to.time;
      // A same-sign pair can overflow before division.
      const time: number = Math.abs(sum) === Infinity ? from.time * 0.5 + to.time * 0.5 : sum / 2;
      // A jump of the body has no second between its two sides.
      if (time <= from.time || time >= to.time) {
        if (movesWithin(from.surface, to.surface, 0) !== "same")
          yield { time: to.time, contact: index, surface: to.surface };
        continue;
      }
      const middle: IPress = read(time);
      const firstHalf = movesWithin(from.surface, middle.surface, spacing);
      if (firstHalf !== "far") {
        const secondHalf = movesWithin(middle.surface, to.surface, spacing);
        if (secondHalf !== "far") {
          if (firstHalf !== "same")
            yield { time: middle.time, contact: index, surface: middle.surface };
          if (secondHalf !== "same")
            yield { time: to.time, contact: index, surface: to.surface };
          continue;
        }
      }
      stack.push([middle, to], [from, middle]);
    }
  }
  yield { time: contact.end, contact: index, surface: null };
  return undefined;
}
