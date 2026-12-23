import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SceneTrack } from "../../scenes/SceneTrack";

/** One body part of a figure, held in one place from one film second to another. */
type IPlant = NonNullable<SceneTrack.IFigure["plants"]>[number];

/** An entry that carries a part, with where it lies in a frame of the values. */
type ICarrier = NonNullable<IPlant["carrier"]> & { readonly offset: number };

/** What a contact says about the part it holds. */
type IContact = Pick<
  IAutoMoviePerformanceReader.IContact,
  "performer" | "part" | "kind" | "load" | "support" | "start" | "end"
>;

/** The recorded layout and values, with the props that ride on a bone. */
type ITrack = Pick<SceneTrack.ITrack, "orders" | "values" | "frames" | "attachments">;

/**
 * The spans over which each figure's recorded parts rest on what carries them.
 *
 * Playback turns every joint in its parent's frame between two stored frames,
 * so a planted part would drift on its arc. It is held in place instead where
 * a contact carries the body and the part keeps one place, whatever the part is
 * and whatever it bears on. The place is one in the world, on a floor, a stair
 * or a wall, or else one on the support of the contact while that moves: the
 * deck of a ship, a saddle or another person. Reading the stored places leaves
 * out the time a foot still rolls.
 *
 * A part on a pedal, which moves within its prop, keeps its recorded path, since
 * the values hold such a piece relative to the prop. So does a part on a prop
 * that a person holds, since that prop follows the hand.
 *
 * @param contacts The performance's contacts.
 * @param subjects The subject of each group of the track.
 * @param people How many leading groups are figures.
 * @param track The recorded layout and values.
 * @param time The film second of a frame.
 * @returns Each figure's spans by its subject; a figure without one is absent.
 */
export function prepareTakePlants(
  contacts: readonly IContact[],
  subjects: readonly string[],
  people: number,
  track: ITrack,
  time: (frame: number) => number,
): ReadonlyMap<string, IPlant[]> {
  const { orders, values, frames } = track;
  const width: number = values.length / frames;
  const starts: readonly number[] = orders.map((_order: string[], group: number): number =>
    SceneTrack.STRIDE * orders.slice(0, group).reduce((sum: number, order: string[]): number => sum + order.length, 0));
  const plants: Map<string, IPlant[]> = new Map();
  for (const contact of contacts) {
    if (!bears(contact)) continue;
    const figure: number = subjects.indexOf(contact.performer);
    const entry: number = figure < 0 || figure >= people ? -1 : orders[figure]!.indexOf(contact.part);
    if (entry < 0) continue;
    const offset: number = starts[figure]! + SceneTrack.STRIDE * entry;
    const carriers: readonly (ICarrier | undefined)[] = [
      undefined, ...listCarriers(contact.support, subjects, people, orders, starts),
    ];
    function rests(frame: number, carrier: ICarrier | undefined): boolean {
      const from: number = frame * width;
      if (carrier === undefined)
        return [0, 1, 2].every((axis: number): boolean => values[from + offset + axis] === values[from + width + offset + axis]);
      const rides: boolean = (track.attachments ?? []).some(({ group, start, end }: SceneTrack.IAttachment): boolean =>
        group === carrier.group && start < time(frame + 1) && end > time(frame));
      return !rides && restsOn(values, [from, from + width], offset, carrier.offset, carrier.group >= people);
    }
    const held: IPlant[] = plants.get(contact.performer) ?? [];
    for (let frame: number = 0; frame + 1 < frames; ++frame) {
      if (time(frame) < contact.start || time(frame + 1) > contact.end) continue;
      const found: number = carriers.findIndex((one: ICarrier | undefined): boolean => rests(frame, one));
      if (found < 0) continue;
      const carrier: ICarrier | undefined = carriers[found];
      const first: number = frame;
      while (frame + 2 < frames && time(frame + 2) <= contact.end && rests(frame + 1, carrier)) ++frame;
      const last: number = frame + 1;
      // The bounds stand between frames, so rounding cannot drop an end frame.
      held.push({
        bone: contact.part,
        start: first === 0 ? contact.start : Math.max(contact.start, (time(first - 1) + time(first)) / 2),
        end: last + 1 === frames ? contact.end : Math.min(contact.end, (time(last) + time(last + 1)) / 2),
        ...(carrier === undefined ? {} : { carrier: { group: carrier.group, bone: carrier.bone } }),
      });
    }
    if (held.length > 0) plants.set(contact.performer, held);
  }
  return plants;
}

/** A grip carries the body only by a declared load, and a strike never does. */
function bears({ kind, load }: IContact): boolean {
  if (kind === "strike") return false;
  return kind === "grip" ? load !== undefined && load > 0 : load !== 0;
}

/**
 * The entries that may carry a part on a support: a prop by its own frame, a
 * person by the named bone, or by any bone when the support is a region of skin.
 */
function listCarriers(
  support: IContact["support"],
  subjects: readonly string[],
  people: number,
  orders: readonly (readonly string[])[],
  starts: readonly number[],
): ICarrier[] {
  if (support.kind === "ground") return [];
  const group: number = subjects.indexOf(support.subject);
  if (group < 0 || (support.kind === "person") !== group < people) return [];
  const order: readonly string[] = orders[group]!;
  const bones: readonly string[] =
    support.kind === "prop" ? order.slice(0, 1)
    : support.type === "bone" ? order.filter((bone: string): boolean => bone === support.bone)
    : order;
  return bones.map((bone: string): ICarrier => ({
    group, bone, offset: starts[group]! + SceneTrack.STRIDE * order.indexOf(bone),
  }));
}

/**
 * Whether a part keeps its place in a carrier's frame from one frame to the
 * next, within the rounding of the stored units.
 *
 * @param rows Where the two frames begin in the values.
 * @param rigid Whether the carrier is a prop, stored in the world's own axes,
 *   while a figure is stored with X and Z exchanged.
 */
function restsOn(
  values: SceneTrack.Values,
  rows: readonly [number, number],
  part: number,
  carrier: number,
  rigid: boolean,
): boolean {
  // Half a stored unit on every coordinate of both places at both frames.
  let slack: number = 2 * Math.sqrt(3) / SceneTrack.POSITION_SCALE;
  const [from, to]: IAutoMovieVector3[] = rows.map((row: number): IAutoMovieVector3 => {
    const { position, rotation }: SceneTrack.ITransform = read(values, row + carrier, rigid);
    const lever: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(read(values, row + part, false).position, position);
    // Half a unit on each of four components turns a unit quaternion by at most
    // two units of its scale.
    slack += 2 * AutoMovieGeometryVector3.length(lever) / SceneTrack.ROTATION_SCALE;
    return AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), lever);
  });
  return AutoMovieGeometryVector3.distance(from!, to!) <= slack;
}

/** Decode one stored entry, exchanging X and Z when asked. */
function read(values: SceneTrack.Values, offset: number, exchange: boolean): IAutoMovieRigidTransform {
  const [x, y, z]: number[] = [0, 1, 2].map((axis: number): number => values[offset + axis]! / SceneTrack.POSITION_SCALE);
  const [qx, qy, qz, qw]: number[] = [3, 4, 5, 6].map((axis: number): number => values[offset + axis]!);
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: qx!, y: qy!, z: qz!, w: qw! });
  if (!exchange) return { position: { x: x!, y: y!, z: z! }, rotation };
  return {
    position: { x: z!, y: y!, z: x! },
    rotation: { x: -rotation.z, y: -rotation.y, z: -rotation.x, w: rotation.w },
  };
}
