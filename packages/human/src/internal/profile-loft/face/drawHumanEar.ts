import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { smoothHumanShare } from "../limb/smoothHumanShare";
import { limitHumanOffset } from "../limitHumanOffset";
import type { IHumanEar } from "./IHumanEar";
import { betweenHumanPoints } from "./betweenHumanPoints";
import { rootHumanEar } from "./rootHumanEar";
import { roundHumanCourse } from "./roundHumanCourse";

const DETAIL: number = 0.8;
/** Points of a sketch round the ear. */
const POINTS: number = 72;
/**
 * Sketches on the floor of the concha as shares of the way from its middle to
 * where the skin starts to turn up the wall. That is this many ways of the turn
 * before its foot, but at least the second share of the way to the foot.
 */
const FLOOR: readonly number[] = [0.25, 0.5, 0.75, 1];
const BEFORE = { ways: 1.5, least: 0.4 } as const;
/** The skin turns over these ways at the foot of the wall, at its rim, in the furrow and behind the auricle, in millimetres. */
const FOOT: number = 3;
const RIM: number = 5.84;
const FURROW: number = 8;
const BEHIND: number = 7.81;
/** The helix is a tube: its sides turn over this share of its breadth. */
const TUBE: number = 0.5;
/**
 * Its foot on the inner side lies this share of its breadth from its crest: under
 * it beside a deep furrow, and before it on the lobule, which has no step. The
 * outer edge stands this far under the crest.
 */
const INNER: number = 0.45;
const OUTER: number = 1.5;
/** The shell of the concha ends this deep under the floor, in millimetres. */
const DEEP: number = 12;
/**
 * Where the edge grows out of the head, the auricle runs from the rim of the
 * concha into the head's skin, as far as the edge lies: shares of that way, how
 * far it still stands over that skin against the rim, and against the crest of
 * the helix, whose root runs out there as a broad mound. Then it dives under it.
 * Millimetres.
 */
const RUN: readonly (readonly [share: number, stand: number, root: number])[] = [
  [0.3, 0.55, 0.35],
  [0.62, 0.2, 0.8],
  [0.95, 0.03, 0.45],
];
/** From this corner after the rim on, the section looks at the head. */
const UNDER: number = 4;
/** The crus runs into the rim over this height, in millimetres. */
const SOFT: number = 1;
/** Where the crus lifts the floor to this height under the rim, in millimetres, the foot goes back to this share of the way to the rim, for no wall is left. */
const WALL = { height: 5, foot: 0.9 } as const;
/** Before the edge the mound runs out forward and down, as the helix does: shares of its height over the head's skin, how far off and how high it is there. */
const MOUND: readonly (readonly [off: number, high: number])[] = [
  [0.6, 0.16],
  [1.1, 0],
];
const COURSE: AutoMovieVector2Tuple = [-0.77, -0.64];
/** The skin goes under that of the head this far outside the edge, and this deep there and under the edge. */
const DIVE = { aside: 1.5, first: 2, last: 7 } as const;

/**
 * Draw the left ear in sketches round the middle of its concha. They widen over
 * the floor, rise along the wall, run over the antihelix and the scapha, turn
 * round the helix and come back behind the auricle and the concha into the
 * head. So the whole ear is one skin.
 */
export function drawHumanEar(
  ear: IHumanEar,
): AutoMovieGeometryLoftAssembly.ISketch {
  const columns: readonly (readonly AutoMovieVector3Tuple[])[] = Array.from(
    { length: POINTS },
    (_, i) => trace(ear, i / POINTS),
  );
  const [back, up] = ear.middle;
  return {
    detail: DETAIL,
    rows: columns[0]!.map((_, k) =>
      columns.map((column) => ear.place(column[k]!)),
    ),
    start: ear.place([back, up, ear.middle[2] + ear.crus(back, up)]),
    end: ear.place(
      V.scale(
        columns.reduce(
          (sum, column) => V.add(sum, column.at(-1)!),
          [0, 0, 0] as AutoMovieVector3Tuple,
        ),
        1 / columns.length,
      ),
    ),
  };
}

/** Way from the middle of the concha to the edge at a turn, along the plate. */
function outwardAt(
  { middle, edge }: IHumanEar,
  turn: number,
): AutoMovieVector3Tuple {
  const [back, up] = V.sub(edge(turn), middle);
  return V.unit([back, up, 0]) ?? [1, 0, 0];
}

/** Section of the ear at a turn, from the floor of the concha over the edge into the head. */
function trace(ear: IHumanEar, turn: number): AutoMovieVector3Tuple[] {
  const { middle, helix, narrow, crus } = ear;
  const [base, rim, furrow, edge, behind]: AutoMovieVector3Tuple[] =
    [
      ear.foot(turn),
      ear.rim(turn),
      ear.furrow(turn),
      ear.edge(turn),
      ear.behind(turn),
    ];
  /** The floor with the crus over it. Where that reaches the rim, the wall is gone. */
  const floor = (
    [back, up]: readonly [number, number, number],
    height: number,
  ): AutoMovieVector3Tuple => {
    const over: number = height + crus(back, up) - rim![2];
    return [back, up, rim![2] + (over - Math.hypot(over, SOFT)) / 2];
  };
  const lost: number = smoothHumanShare(
    (floor(base!, base![2])[2] - rim![2]) / WALL.height + 1,
  );
  const beside: AutoMovieVector3Tuple = betweenHumanPoints(
    middle,
    rim!,
    WALL.foot,
  );
  const start: AutoMovieVector3Tuple = betweenHumanPoints(
    base!,
    [beside[0], beside[1], base![2]],
    lost,
  );
  const foot: AutoMovieVector3Tuple = floor(start, base![2]);
  const root: number = ear.rooted(turn);
  const outward: AutoMovieVector3Tuple = outwardAt(ear, turn);
  const low: number = Math.min(middle[2], base![2]) - DEEP;
  const end = (from: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const beside = [-1, 1].map((step) => ({
      at: ear.behind(turn + step / POINTS),
      out: outwardAt(ear, turn + step / POINTS),
    }));
    const [back, up] = V.sub(
      from,
      V.scale(
        outward,
        limitHumanOffset(
          { at: from, out: outward },
          beside,
          narrow * (from[2] - low),
        ),
      ),
    );
    return [back, up, low];
  };

  // The free edge carries the helix. On the head the skin runs out into that of the head instead.
  const crest: AutoMovieVector3Tuple = V.sub(edge!, V.scale(outward, helix));
  const step: number = Math.min(
    INNER * helix,
    Math.max(0, edge![2] - furrow![2]),
  );
  const free: readonly AutoMovieVector3Tuple[] = [
    furrow!,
    V.sub(crest, V.add(V.scale(outward, INNER * helix - step), [0, 0, step])),
    crest,
    edge!,
    [edge![0], edge![1], edge![2] - OUTER * helix],
    behind!,
    end(behind!),
  ];
  const on = (share: number): AutoMovieVector3Tuple => {
    const [back, up] = V.add(rim!, V.scale(V.sub(edge!, rim!), share));
    return [back, up, ear.head(back, up)];
  };
  const stand: number = rim![2] - ear.head(rim![0], rim![1]);
  const ridge: number = Math.max(0, edge![2] - ear.head(edge![0], edge![1]));
  const [first, second, third]: AutoMovieVector3Tuple[] = RUN.map(
    ([share, over, root]) =>
      V.add(on(share), [0, 0, over * stand + root * ridge]),
  );
  const way: number = V.norm(V.sub(edge!, rim!));
  const past: AutoMovieVector3Tuple = V.sub(on(1 + DIVE.aside / way), [
    0,
    0,
    DIVE.first,
  ]);
  const under: AutoMovieVector3Tuple = V.sub(on(1), [0, 0, DIVE.last]);
  const [slope, sunk]: AutoMovieVector3Tuple[] = [betweenHumanPoints(third!, past, 0.5), past].map(
    ([back, up], i) => {
      const [off, high] = MOUND[i]!;
      const way: number = off * ridge * ear.mound(turn);
      const at: AutoMovieVector2Tuple = [
        back + way * COURSE[0],
        up + way * COURSE[1],
      ];
      return [...at, ear.head(...at) + high * ridge - (i ? DIVE.first : 0)];
    },
  );
  const grown: readonly AutoMovieVector3Tuple[] = [
    first!,
    second!,
    third!,
    slope!,
    sunk!,
    under,
    [under[0], under[1], low],
  ];
  const flat: number = Math.max(
    BEFORE.least,
    1 - BEFORE.ways * FOOT / Math.max(FOOT, V.norm(V.sub(start, [middle[0], middle[1], start[2]]))),
  );
  // The floor has no point in its middle, where all sections meet.
  const bowl: readonly AutoMovieVector3Tuple[] = FLOOR.map((part) =>
    floor(
      betweenHumanPoints(middle, start, flat * part),
      middle[2] + (flat * part) ** 2 * (base![2] - middle[2]),
    ),
  );
  const course: readonly AutoMovieVector3Tuple[] = [bowl.at(-1)!, foot, rim!, ...free.map((
    point,
    k,
  ) =>
    betweenHumanPoints(point, grown[k]!, rootHumanEar(turn, root, k < UNDER ? "seen" : "head")))];
  return [
    ...bowl,
    ...roundHumanCourse(course, [FOOT, RIM, FURROW, TUBE * helix, TUBE * helix, TUBE * helix, TUBE * helix, BEHIND]),
    betweenHumanPoints(course.at(-2)!, course.at(-1)!, 0.6),
    course.at(-1)!,
  ];
}
