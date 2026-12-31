import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import type { IHumanLimbTube } from "./IHumanLimbTube";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;
type ITrunk = Pick<IHumanLimbTube, "reach" | "frame" | "at" | "placeOf" | "bearing" | "over">;

/** The root's first ring keeps this share of the room round it at least, so that no ring shrinks to a point. */
const KEPT: number = 0.1;
/** Places below and above the first ring, and directions, on which the trunk's skin nearest to it is looked for. */
const AROUND: { readonly place: number; readonly steps: number; readonly turn: number } = {
  place: 0.36,
  steps: 12,
  turn: 15,
};

/**
 * Seat the head on the neck of the trunk. Up to where the trunk's end dives, the neck's
 * skin is the trunk's alone, and the root of the head lies ever deeper under it downwards.
 * Above it the nape and sides still follow the measured neck. The
 * tape slopes up behind the head and reaches well above the tip of
 * the visible trunk. Release the skin where it leaves for the jaw
 * or occiput, and before the last section at the atlas.
 *
 * The root narrows downwards to a ring round the middle of the trunk, all of which lies as deep under the trunk's
 * skin as the join asks. The throat lies near the bones there and the shoulders are thin, so a root that sank from its
 * own skin alone would come near to another one.
 *
 * Skin of the head that stands off the neck, as the floor under the chin does, stays.
 *
 * @param head Sketch of the head on the trunk's neck, in millimetres. Its first row is the root's and its first column the nape.
 * @param trunk The trunk whose upper end lies in the head.
 * @param girdle Mean radius of the neck, in millimetres.
 * @param half Radius of the neck by which its join with the head is measured, in millimetres.
 */
export function seatHumanHead(
  head: ISketch,
  trunk: ITrunk,
  girdle: number,
  half: number,
): ISketch {
  const { near, over, depth } = HUMAN_HEAD_REACH;
  const { tip = trunk.reach.to - over } = trunk.reach;
  const firstPlaces = head.rows[0]!.map((point) => trunk.placeOf(point));
  let lowest = Infinity;
  let highest = -Infinity;
  for (const place of firstPlaces) {
    if (place === null || place >= tip) continue;
    lowest = Math.min(lowest, place);
    highest = Math.max(highest, place);
  }
  if (lowest === Infinity) return head;
  // The rows of the head lean over the sections of the trunk. Each
  // meridian sinks from its own first place. A common one would hold
  // every lower part of the next rows on the ring of the root, beside
  // columns that have left it, and draw pleats round it.
  const from = (k: number): number => {
    const place: number | null = firstPlaces[k] ?? null;
    return place === null || place >= tip ? highest : place;
  };
  // The front of a head has many more columns than the back. The
  // middle of a tilted section is halfway between its extreme levels.
  const root = (lowest + highest) / 2;
  const { middle, ring, centre, frame }: IRoom = roomOf(trunk, root, depth * half);
  const atlas = trunk.frame(trunk.reach.to);
  let base: typeof atlas | undefined;
  const room = near * girdle;
  // ESTIMATE: the side runs from the neck tape to the ear over
  // half a neck radius. The rising tape leaves half that height
  // at the nape unless the occiput stands well off the neck.
  const rise = girdle / 2;
  const level = AutoMovieGeometrySolidVector.dot(atlas.along, atlas.origin);
  const below = (p: AutoMovieVector3Tuple): number => level - AutoMovieGeometrySolidVector.dot(atlas.along, p);
  // Join the two nape profiles with zero slope and curvature of the
  // displacement at both ends. For a gap g across a height h, the
  // quintic's peak slope is 15g/(8h) and its peak second derivative
  // is 10g/(sqrt(3) h²). Reserve two gaps for the slope and the same
  // 10 mm round as under the jaw. Where the profiles already diverge
  // the contact gives way to the occipital curve.
  // The oblique section below the ear has its own radial slope and
  // clearance. Derive its release once, only for meridians that touch.
  const profiles: INapeProfile[] = [];
  // The join runs from the first ring to the trunk tip on each
  // meridian. The buried root leaves the tip with zero slope.
  // Leaving a level band below the tip exposes the rear of the head
  // on the oblique neck tape, especially on short necks.
  const rows = head.rows.map((row, i) => {
    if (i === 0 || row.every((point) => below(point) <= 0)) return row;
    const seat = (point: AutoMovieVector3Tuple, k: number): AutoMovieVector3Tuple => {
      const distance = below(point);
      if (distance <= 0) return point;
      const place: number | null = trunk.placeOf(point);
      if (place === null || place >= trunk.reach.to) return point;
      // The tape was fitted to the unburied tube. Its radial gap
      // uses the section centre, which can lie off the line of bones.
      // Read the contact in the same operation as that gap.
      let contact: AutoMovieVector3Tuple | undefined;
      const gap = trunk.over(point, place, (skin) => { contact = skin; });
      const apart = Math.max(0, gap) / room;
      // A side that crosses the measured neck must approach its
      // tangent from inside as well as outside. Otherwise two
      // straight profiles make a corner at their intersection.
      const touching = gap !== 0 && gap > -room && gap < rise;
      if (place >= tip && !touching) return point;
      let ray: AutoMovieVector3Tuple | undefined;
      let seated = point;
      if (touching) {
        if (!contact) {
          ray = trunk.bearing(point, place).out;
          contact = AutoMovieGeometrySolidVector.sub(point, AutoMovieGeometrySolidVector.scale(ray, gap));
        }
        const skin = contact;
        const ahead = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, skin), trunk.frame(place).front) / gap;
        // The tape is oblique. Its rear climbs toward the atlas
        // while its side passes below the angle of the jaw. Release
        // the side over the full rise and the back over its own
        // height, with zero angular slope at both ends.
        const back = Math.min(1, Math.max(0, -ahead));
        const profile = back > 0
          ? profiles[k] ??= napeProfile(head.rows, k, trunk, below, rise, room)
          : undefined;
        const band = profile ? rise - (rise - profile.height) * back * back : rise;
        // At the tip the tape still covers the side. Above it the
        // free border of the jaw runs back to the angle, 30 degrees
        // ahead of the side. Read its bearing about the section
        // centre even where it is displaced from the line of bones.
        base ??= trunk.frame(tip);
        const high = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, rise, AutoMovieGeometrySolidVector.dot(base.along, AutoMovieGeometrySolidVector.sub(point, base.origin)));
        const floor = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.5, 1, ahead + 0.5 * high);
        // The same contact range limits the outward correction.
        // The cubic has zero slope both on the section and where
        // it leaves the inner skin alone.
        const free = gap < 0
          ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, room, -gap)
          : AutoMovieGeometryUnitStepOperations.smoothstepBetween(room, rise, gap);
        const t = Math.min(1, distance / band);
        const smooth = AutoMovieGeometryUnitStepOperations.smoothstep(t);
        const arc = t * t * t * (10 + t * (6 * t - 15));
        // Where the occiput is already turning, let its curvature
        // survive at the atlas too. The quartic t³(4 - 3t) has zero
        // second derivative there and the same end tangents as the
        // cubic. Their difference is -3t²(1 - t)².
        const bend = t * (1 - t);
        const contactShare = profile
          ? smooth + back * back * (profile.parallel * (arc - smooth) - 3 * profile.steep * bend * bend)
          : smooth;
        const weight = (1 - floor) * contactShare * (1 - free);
        seated = weight === 1 ? skin : AutoMovieGeometrySolidVector.combine([[weight, skin], [1 - weight, point]]);
      }
      if (place >= tip) return seated;
      const startPlace: number = from(k);
      const way: number = Math.min(1, (tip - place) / (tip - startPlace));
      // Evaluate the trunk frame at each vertex's own station so tilted jaw/neck rows
      // dive radially without vertical shear pleats, blending smoothly to `root` only
      // near the closing cap (`way -> 1`).
      const { origin, front } = trunk.frame(place + way * way * (root - place));
      const out = ray ?? trunk.bearing(point, place).out;
      // A quadratic dive changes curvature where the nape enters the
      // trunk. Subtract t²(1−t)³ on the rear meridian to match the
      // exposed curvature at t = 0 and keep the value, slope and
      // curvature at the closing ring. Squaring the rear component
      // returns to the original dive with zero slope at the sides.
      const back = AutoMovieGeometryMath.clamp(-AutoMovieGeometrySolidVector.dot(out, front), 0, 1);
      const left = 1 - way;
      const dive = way * way * (1 - back * back * left * left * left);
      const share = dive * AutoMovieGeometryMath.exp(-apart * apart);
      return AutoMovieGeometrySolidVector.combine([[1 - share, seated], [share, origin], [share * middle, front], [share * ring, out]]);
    };
    // Neighbouring mirror columns usually lie in the same tilted
    // section of the neck. Read that section while its curves are
    // still prepared, but always project and seat each point itself.
    const placed: AutoMovieVector3Tuple[] = new Array(row.length);
    for (let left = 0, right = row.length; left < row.length && left <= right; ++left, --right) {
      placed[left] = seat(row[left]!, left);
      if (left !== right && right < row.length) placed[right] = seat(row[right]!, right);
    }
    return placed;
  });
  // Even samples beyond the tip close on this one buried section.
  const section = rootSection(head.rows[0]!, rows[1], frame, ring);
  rows[0] = section.map(([left, ahead]) =>
    AutoMovieGeometrySolidVector.combine([[1, centre], [left, frame.side], [ahead, frame.front]]));
  return { ...head, rows, start: centre };
}

/** Minimum radius of the fold under the jaw in millimetres. */
const ROUND: number = 10;

interface INapeProfile {
  readonly height: number;
  readonly parallel: number;
  readonly steep: number;
}

/** Draw the radial release in the plane of a posterior meridian and the atlas axis. */
function napeProfile(
  rows: ISketch["rows"],
  column: number,
  trunk: ITrunk,
  below: (point: AutoMovieVector3Tuple) => number,
  rise: number,
  room: number,
): INapeProfile {
  let low = 0;
  let high = rows.length - 1;
  let from = below(rows[low]![column]!);
  let to = below(rows[high]![column]!);
  if (from <= 0 || to > 0) return { height: room, parallel: 1, steep: 0 };
  // Use the same intersection for the radial gap and the derivative
  // of radius against height. The atlas plane can tilt with the neck.
  while (high - low > 1) {
    const i = (low + high) >>> 1;
    const d = below(rows[i]![column]!);
    if (d > 0) {
      low = i;
      from = d;
    } else {
      high = i;
      to = d;
    }
  }
  const t = from / (from - to);
  const a = rows[low]![column]!;
  const b = rows[high]![column]!;
  const skin = AutoMovieGeometrySolidVector.combine([[1 - t, a], [t, b]]);
  const level = trunk.reach.to;
  let radial: AutoMovieVector3Tuple | undefined;
  const gap = Math.abs(trunk.over(skin, level, (contact, centre) => {
    if (centre) radial = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(contact, centre)) ?? undefined;
  }));
  const ray = radial ?? trunk.bearing(skin, level).out;
  const lean = Math.abs(AutoMovieGeometrySolidVector.dot(ray, AutoMovieGeometrySolidVector.sub(b, a))) / (from - to);
  const slant = gap > 0 ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, gap, rise * lean) : 0;
  // The derivative bound varies from the quintic to the cubic as
  // the meridian turns away from the atlas. Keep the release inside
  // the available neck height plus one contact width.
  const curvature = 10 / Math.sqrt(3);
  const round = Math.sqrt((curvature + (6 - curvature) * slant) * ROUND * gap);
  const height = Math.min(rise + room, Math.max(room, 2 * gap, round));
  const parallel = AutoMovieGeometryUnitStepOperations.smoothstepBetween(rise, rise / 2, height);
  return { height, parallel, steep: slant * (1 - parallel) };
}

/** Draw the buried closing section in the measured neck plane, in millimetres. */
function rootSection(
  row: readonly AutoMovieVector3Tuple[],
  next: readonly AutoMovieVector3Tuple[] | undefined,
  { origin, side, front }: ReturnType<ITrunk["frame"]>,
  radius: number,
): AutoMovieVector2Tuple[] {
  const project = (
    points: readonly AutoMovieVector3Tuple[],
    pole: AutoMovieVector3Tuple,
  ): AutoMovieVector2Tuple[] | null => {
    const rays: AutoMovieVector2Tuple[] = [];
    for (const point of points) {
      const off = AutoMovieGeometrySolidVector.sub(point, pole);
      const x = AutoMovieGeometrySolidVector.dot(off, side);
      const y = AutoMovieGeometrySolidVector.dot(off, front);
      const span = Math.sqrt(x * x + y * y);
      if (span === 0) return null;
      rays.push([radius * x / span, radius * y / span]);
    }
    let crossings = 0;
    for (const [k, ray] of rays.entries()) {
      const after = rays[(k + 1) % rays.length]!;
      // Side is along cross front, so a positive planar turn winds
      // against the bone axis and faces out at the lower end.
      if (ray[0] * after[1] <= ray[1] * after[0]) return null;
      if (ray[0] <= 0 && after[0] > 0) ++crossings;
    }
    return crossings === 1 ? rays : null;
  };
  // The axis can lie entirely outside the first outline. Use the
  // corresponding column of the adjoining ring when it winds once.
  const direct = project(row, origin);
  if (direct) return direct;
  if (next?.length === row.length) {
    const adjacent = project(next, origin);
    if (adjacent) return adjacent;
  }
  if (row.length % 2 === 0) {
    const centre = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(row[0]!, row[row.length / 2]!), 0.5);
    const own = project(row, centre);
    if (own) return own;
  }
  // A folded projection still has a perimeter. Only a collapsed
  // outline lacks distinct arc lengths for its columns.
  const lengths = row.map((p, i) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(row[(i + 1) % row.length]!, p)));
  const whole = lengths.reduce((sum, length) => sum + length, 0);
  const distinct = lengths.every((length) => length > 0 && length < whole / 2);
  let walked = 0;
  return lengths.map((length, i): AutoMovieVector2Tuple => {
    const angle = 2 * Math.PI * (distinct ? walked / whole : i / row.length);
    walked += length;
    return [radius * AutoMovieGeometryMath.sin(angle), -radius * AutoMovieGeometryMath.cos(angle)];
  });
}

/** The room in the trunk where the root of the head begins. */
interface IRoom {
  /** The closing ring and its rays share one section. */
  readonly frame: ReturnType<ITrunk["frame"]>;
  /** Centre of the closing fan on the selected neck section, in millimetres. */
  readonly centre: AutoMovieVector3Tuple;
  /** Middle between the back and the front of the trunk there, before its bones, in millimetres. */
  readonly middle: number;
  /** Radius of the root's first ring round that middle, in millimetres. */
  readonly ring: number;
}

/** @param deep How deep the first ring is to lie under the trunk's skin, in millimetres. */
function roomOf({ at, frame, reach }: ITrunk, from: number, deep: number): IRoom {
  const section = frame(from);
  const { origin, front } = section;
  const fore = at(from, 90);
  const back = at(from, -90);
  const middle: number = AutoMovieGeometrySolidVector.dot(
    front,
    AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(fore, back), 0.5), origin),
  );
  const centre: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(origin, AutoMovieGeometrySolidVector.scale(front, middle));
  let room: number = Infinity;
  let previous: number | undefined;
  for (let i = -AROUND.steps; i <= AROUND.steps; ++i) {
    const place = AutoMovieGeometryMath.clamp(from + AROUND.place * i / AROUND.steps, reach.from, reach.to);
    // Clamping can repeat either end section. Its distance to the
    // same centre cannot decrease on a second visit.
    if (place === previous) continue;
    previous = place;
    for (let turn = -90; turn <= 90; turn += AROUND.turn) {
      const point = place === from && turn === 90
        ? fore
        : place === from && turn === -90
          ? back
          : at(place, turn);
      room = Math.min(room, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, centre)));
    }
  }
  return { middle, ring: Math.max(KEPT * room, room - deep), centre, frame: section };
}
