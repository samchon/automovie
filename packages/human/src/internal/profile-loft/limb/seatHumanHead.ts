import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
 * From there on the head stays as it is. Its skin is laid on that of the neck already, and runs from there to the jaw.
 *
 * The root narrows downwards to a ring round the middle of the trunk, all of which lies as deep under the trunk's
 * skin as the join asks. The throat lies near the bones there and the shoulders are thin, so a root that sank from its
 * own skin alone would come near to another one.
 *
 * Skin of the head that stands off the neck, as the floor under the chin does, stays.
 *
 * @param head Sketch of the head on the trunk's neck, in millimetres. Its first row is the root's.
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
  const start: number[] = firstPlaces.flatMap(
    (place) => (place === null || place >= tip ? [] : [place]),
  );
  if (!start.length) return head;
  // The rows of the head lean over the sections of the trunk. Each
  // meridian sinks from its own first place. A common one would hold
  // every lower part of the next rows on the ring of the root, beside
  // columns that have left it, and draw pleats round it.
  const from = (k: number): number => {
    const place: number | null = firstPlaces[k] ?? null;
    return place === null || place >= tip ? highest : place;
  };
  const highest: number = Math.max(...start);
  // The front of a head has many more columns than the back. The
  // middle of a tilted section is halfway between its extreme levels.
  const root: number = middleOf(start);
  const { middle, ring, centre }: IRoom = roomOf(trunk, root, depth * half);
  // Keep head and trunk on one shared neck skin across a root band below `tip`,
  // and sink every column only below that band. ESTIMATE: `max(2 * detail, 0.25 * girdle)`
  // spans at least two mesh cells and a quarter of the neck radius across all builds.
  const neckSpan: number = V.norm(
    V.sub(trunk.frame(tip).origin, trunk.frame(root).origin),
  );
  const bandMm: number = Math.max(2 * head.detail, 0.25 * girdle);
  const bandSpan: number = neckSpan > 0
    ? bandMm * (tip - root) / neckSpan
    : 0;
  const rows: AutoMovieVector3Tuple[][] = head.rows.slice(1).map((row) => {
    const places = row.map((point) => trunk.placeOf(point));
    const under: number[] = places.flatMap((place) => (place === null || place >= tip ? [] : [place]));
    if (!under.length) return [...row];
    return row.map((point, k) => {
      const place: number | null = places[k]!;
      if (place === null || place >= tip) return point;
      const startPlace: number = from(k);
      const diveStart: number = Math.max((tip + startPlace) / 2, tip - bandSpan);
      if (place >= diveStart) return point;
      const { out } = trunk.bearing(point, place);
      const apart: number = Math.max(0, trunk.over(point, place)) / (near * girdle);
      const way: number = Math.min(1, (diveStart - place) / (diveStart - startPlace));
      const share: number = way * way * AutoMovieGeometryMath.exp(-apart * apart);
      // Evaluate the trunk frame at each vertex's own station so tilted jaw/neck rows
      // dive radially without vertical shear pleats, blending smoothly to `root` only
      // near the closing cap (`way -> 1`).
      const { origin, front } = trunk.frame(place + way * way * (root - place));
      return V.combine([[1 - share, point], [share, origin], [share * middle, front], [share * ring, out]]);
    });
  });
  // Even samples beyond the tip close on this one buried section.
  const rays = bearings(head.rows[0]!, rows[0], trunk.frame(root));
  const first = rays.map((ray) => V.add(centre, V.scale(ray, ring)));
  return { ...head, rows: [first, ...rows], start: centre };
}

/** Keep the order and spacing of the meridians around the cap. */
function bearings(
  row: readonly AutoMovieVector3Tuple[],
  next: readonly AutoMovieVector3Tuple[] | undefined,
  { origin, side, front, along }: ReturnType<ITrunk["frame"]>,
): AutoMovieVector3Tuple[] {
  const project = (
    points: readonly AutoMovieVector3Tuple[],
    pole: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple[] | null => {
    const rays: AutoMovieVector3Tuple[] = [];
    for (const point of points) {
      const off = V.sub(point, pole);
      const ray = V.unit(V.combine([[V.dot(off, side), side], [V.dot(off, front), front]]));
      if (!ray) return null;
      rays.push(ray);
    }
    let crossings = 0;
    for (const [k, ray] of rays.entries()) {
      const after = rays[(k + 1) % rays.length]!;
      if (V.dot(V.cross(ray, after), along) >= 0) return null;
      if (V.dot(ray, side) <= 0 && V.dot(after, side) > 0) ++crossings;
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
    const centre = V.scale(V.add(row[0]!, row[row.length / 2]!), 0.5);
    const own = project(row, centre);
    if (own) return own;
  }
  // A folded projection still has a perimeter. Only a collapsed
  // outline lacks distinct arc lengths for its columns.
  const lengths = row.map((p, i) => V.norm(V.sub(row[(i + 1) % row.length]!, p)));
  const whole = lengths.reduce((sum, length) => sum + length, 0);
  const distinct = lengths.every((length) => length > 0 && length < whole / 2);
  let walked = 0;
  return lengths.map((length, i) => {
    const angle = 2 * Math.PI * (distinct ? walked / whole : i / row.length);
    walked += length;
    return V.combine([[AutoMovieGeometryMath.sin(angle), side], [-AutoMovieGeometryMath.cos(angle), front]]);
  });
}

/** The room in the trunk where the root of the head begins. */
interface IRoom {
  /** Centre of the closing fan on the selected neck section, in millimetres. */
  readonly centre: AutoMovieVector3Tuple;
  /** Middle between the back and the front of the trunk there, before its bones, in millimetres. */
  readonly middle: number;
  /** Radius of the root's first ring round that middle, in millimetres. */
  readonly ring: number;
}

function middleOf(values: readonly number[]): number {
  return (Math.min(...values) + Math.max(...values)) / 2;
}

/** @param deep How deep the first ring is to lie under the trunk's skin, in millimetres. */
function roomOf({ at, frame, reach }: ITrunk, from: number, deep: number): IRoom {
  const { origin, front } = frame(from);
  const fore = at(from, 90);
  const back = at(from, -90);
  const middle: number = V.dot(
    front,
    V.sub(V.scale(V.add(fore, back), 0.5), origin),
  );
  const centre: AutoMovieVector3Tuple = V.add(origin, V.scale(front, middle));
  let room: number = Infinity;
  for (let i: number = -AROUND.steps; i <= AROUND.steps; ++i) for (
    let turn: number = -90;
    turn <= 90;
    turn += AROUND.turn
  )
    {
      const point = i === 0 && turn === 90
        ? fore
        : i === 0 && turn === -90
          ? back
          : at(AutoMovieGeometryMath.clamp(from + AROUND.place * i / AROUND.steps, reach.from, reach.to), turn);
      room = Math.min(room, V.norm(V.sub(point, centre)));
    }
  return { middle, ring: Math.max(KEPT * room, room - deep), centre };
}
