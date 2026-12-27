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
  // The rows of the head lean over the sections of the trunk. The whole first one lies at the full depth.
  const from: number = Math.max(...start);
  const root: number = meanOf(start);
  const { middle, ring }: IRoom = roomOf(trunk, root, depth * half);
  const rows: AutoMovieVector3Tuple[][] = head.rows.map((row, i) => {
    // A tilted cap may straddle the tip plane or extend past the trunk.
    // Its outside samples still belong to the buried ring. Leaving even
    // one on the original outline exposes the fan that closes the head.
    if (i === 0) {
      const { origin, front, side, along } = trunk.frame(root);
      const centre = V.add(origin, V.scale(front, middle));
      // A displaced outline can pass entirely in front of the neck
      // axis. A radial projection from that axis doubles back. Keep
      // the original bearings only when they wind once in row order.
      const rays = row.map((point) => trunk.bearing(point, root).out);
      let crossings = 0;
      const ordered: boolean = rays.every((ray, k) => {
        const next = rays[(k + 1) % rays.length]!;
        if (V.dot(ray, side) <= 0 && V.dot(next, side) > 0) ++crossings;
        return V.dot(V.cross(ray, next), along) < 0;
      }) && crossings === 1;
      return rays.map((ray, k) => {
        if (ordered) return V.add(centre, V.scale(ray, ring));
        // The head row starts at the nape, passes the left side and
        // reaches the throat halfway round, even on a tilted section.
        const turn: number = 2 * Math.PI * k / rays.length;
        return V.combine([
          [1, centre], [ring * AutoMovieGeometryMath.sin(turn), side],
          [-ring * AutoMovieGeometryMath.cos(turn), front],
        ]);
      });
    }
    const places = row.map((point) => trunk.placeOf(point));
    const under: number[] = places.flatMap((place) => (place === null || place >= tip ? [] : [place]));
    if (!under.length) return [...row];
    // One ring lies in one section, so no two of them meet.
    const { origin, front } = trunk.frame(meanOf(under));
    return row.map((point, k) => {
      const place: number | null = places[k]!;
      if (place === null || place >= tip) return point;
      const { out } = trunk.bearing(point, place);
      const apart: number = Math.max(0, trunk.over(point, place)) / (near * girdle);
      const way: number = Math.min(1, (tip - place) / (tip - from));
      const share: number = way * way * AutoMovieGeometryMath.exp(-apart * apart);
      return V.combine([[1 - share, point], [share, origin], [share * middle, front], [share * ring, out]]);
    });
  });
  const first: readonly AutoMovieVector3Tuple[] = rows[0]!;
  return {
    ...head,
    rows,
    start: V.combine(first.map((point) => [1 / first.length, point])),
  };
}

/** The room in the trunk where the root of the head begins. */
interface IRoom {
  /** Middle between the back and the front of the trunk there, before its bones, in millimetres. */
  readonly middle: number;
  /** Radius of the root's first ring round that middle, in millimetres. */
  readonly ring: number;
}

function meanOf(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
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
  return { middle, ring: Math.max(KEPT * room, room - deep) };
}
