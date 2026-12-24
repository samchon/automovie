import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import type { IImprintEvent } from "./IImprintEvent";
import { movesWithin } from "./movesWithin";

/**
 * Seconds at which a contact is pressed: its start, and then so many that no
 * vertex of the body moves farther than one spacing between two of them. A body
 * that stands still is pressed once. The last event is its leaving.
 */
export function listImprintEvents(
  contact: AutoMovieGeometryGroundImprint.IContact,
  index: number,
  spacing: number,
): IImprintEvent[] {
  interface IPress {
    readonly time: number;
    readonly surface: AutoMovieGeometryGroundImprint.ISurface;
  }
  function read(time: number): IPress {
    return { time, surface: contact.surface(time) };
  }
  const presses: IPress[] = [read(contact.start)];
  function add(press: IPress): void {
    if (!movesWithin(presses.at(-1)!.surface, press.surface, 0))
      presses.push(press);
  }
  function divide(from: IPress, to: IPress): void {
    const time: number = (from.time + to.time) / 2;
    // A jump of the body has no second between its two sides.
    if (time <= from.time || time >= to.time) return add(to);
    const middle: IPress = read(time);
    if (
      movesWithin(from.surface, middle.surface, spacing) &&
      movesWithin(middle.surface, to.surface, spacing)
    ) {
      add(middle);
      add(to);
      return;
    }
    divide(from, middle);
    divide(middle, to);
  }
  if (contact.end > contact.start) divide(presses[0]!, read(contact.end));
  return [
    ...presses.map(
      ({ time, surface }: IPress): IImprintEvent => ({
        time,
        contact: index,
        surface,
      }),
    ),
    { time: contact.end, contact: index, surface: null },
  ];
}
