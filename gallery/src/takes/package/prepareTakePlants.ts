import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import { SceneTrack } from "../../scenes/SceneTrack";

/** One body part of a figure, held in the world from one film second to another. */
type IPlant = NonNullable<SceneTrack.IFigure["plants"]>[number];

/**
 * The spans over which each figure's recorded parts rest on what carries them.
 *
 * Playback turns every joint in its parent's frame between two stored frames,
 * so a planted part would drift on its arc. It is held in place instead where
 * a contact carries the body and the part keeps one stored position, whatever
 * the part is and whatever it bears on: the floor, a stair, a wall, a rail or
 * another person. Reading the stored positions leaves out the time a foot
 * still rolls and every contact on a support that moves.
 *
 * @param contacts The performance's contacts.
 * @param figures The figures, in the order of the track's leading groups.
 * @param track The recorded layout and values.
 * @param time The film second of a frame.
 * @returns Each figure's spans by its subject; a figure without one is absent.
 */
export function prepareTakePlants(
  contacts: readonly Pick<
    IAutoMoviePerformanceReader.IContact,
    "performer" | "part" | "kind" | "load" | "start" | "end"
  >[],
  figures: readonly { readonly subject: string }[],
  track: Pick<SceneTrack.ITrack, "orders" | "values" | "frames">,
  time: (frame: number) => number,
): ReadonlyMap<string, IPlant[]> {
  const { orders, values, frames } = track;
  const width: number = values.length / frames;
  const rows: ReadonlyMap<string, ReadonlyMap<string, number>> = offsets(figures, orders);
  const plants: Map<string, IPlant[]> = new Map();
  for (const contact of contacts) {
    if (!bears(contact)) continue;
    const offset: number | undefined = rows.get(contact.performer)?.get(contact.part);
    if (offset === undefined) continue;
    function rests(frame: number): boolean {
      const at: number = frame * width + offset!;
      return [0, 1, 2].every((axis: number): boolean => values[at + axis] === values[at + width + axis]);
    }
    const held: IPlant[] = plants.get(contact.performer) ?? [];
    for (let frame: number = 0; frame + 1 < frames; ++frame) {
      if (time(frame) < contact.start || time(frame + 1) > contact.end || !rests(frame)) continue;
      const first: number = frame;
      while (frame + 2 < frames && time(frame + 2) <= contact.end && rests(frame + 1)) ++frame;
      const last: number = frame + 1;
      // The bounds stand between frames, so rounding cannot drop an end frame.
      held.push({
        bone: contact.part,
        start: first === 0 ? contact.start : Math.max(contact.start, (time(first - 1) + time(first)) / 2),
        end: last + 1 === frames ? contact.end : Math.min(contact.end, (time(last) + time(last + 1)) / 2),
      });
    }
    if (held.length > 0) plants.set(contact.performer, held);
  }
  // @todo A plant of the playback in `@automovie/geometry` stands still in the
  // world. Once it can name the packed entry that carries it, a part on a
  // moving deck or animal is held in that entry's frame here.
  return plants;
}

/** A grip carries the body only by a declared load, and a strike never does. */
function bears({ kind, load }: Pick<IAutoMoviePerformanceReader.IContact, "kind" | "load">): boolean {
  if (kind === "strike") return false;
  return kind === "grip" ? load !== undefined && load > 0 : load !== 0;
}

/** Where each figure's parts begin within a frame of the packed values. */
function offsets(
  figures: readonly { readonly subject: string }[],
  orders: readonly (readonly string[])[],
): ReadonlyMap<string, ReadonlyMap<string, number>> {
  const rows: Map<string, ReadonlyMap<string, number>> = new Map();
  let entry: number = 0;
  for (const [group, { subject }] of figures.entries())
    rows.set(
      subject,
      new Map(orders[group]!.map((part: string): [string, number] => [part, SceneTrack.STRIDE * entry++])),
    );
  return rows;
}
