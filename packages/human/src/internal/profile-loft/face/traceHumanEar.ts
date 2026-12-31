import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { limitHumanOffset } from "../limitHumanOffset";
import type { IHumanEar } from "./IHumanEar";
import { betweenHumanPoints } from "./betweenHumanPoints";
import { rootHumanEar } from "./rootHumanEar";
import { roundHumanCourse } from "./roundHumanCourse";

/**
 * Sketches on the floor of the concha as shares of the way from its middle to
 * where the skin starts to turn up the wall. That is this many ways of the turn
 * before its foot, but at least the second share of the way to the foot.
 */
const FLOOR: readonly number[] = [0.25, 0.5, 0.75, 1];
const BEFORE = { ways: 1.5, least: 0.4 } as const;
/**
 * The skin turns over these ways at the foot of the wall, at its rim, in the furrow
 * and behind the auricle. These and all further ways are shares of the plate's
 * breadth, as the lines of the ear are. ESTIMATE: read on one woman.
 */
const FOOT: number = 0.0867;
const RIM: number = 0.1688;
const FURROW: number = 0.2312;
const BEHIND: number = 0.2257;
/** The helix is a tube: its sides turn over this share of its breadth. */
const TUBE: number = 0.5;
/**
 * Its foot on the inner side lies this share of its breadth under its crest beside a
 * deep furrow. Where the furrow runs out, the foot goes back to this share of the way
 * to its bottom, so the step becomes a slope and leaves no crease on the lobule. The
 * outer edge stands this far under the crest.
 */
const INNER: number = 0.45;
const FLAT: number = 0.5;
const OUTER: number = 1.5;
/** The shell of the concha ends this deep under the floor. */
const DEEP: number = 0.3468;
/**
 * Where the edge grows out of the head, the auricle runs from the rim of the
 * concha into the head's skin, as far as the edge lies: shares of that way, how
 * far it still stands over that skin against the rim, and against the crest of
 * the helix, whose root runs out there as a broad mound. Then it dives under it. It comes down to that skin on a slope, since two skins
 * that lie almost flat on each other join in crumbs.
 */
const RUN: readonly (readonly [share: number, stand: number, root: number])[] = [
  [0.25, 0.55, 0.2],
  [0.58, 0.22, 0.22],
  [0.9, 0.02, 0.05],
];
/** Before the crest of the helix sinks into the skin of the head its mound runs out over this height. A sunk crest lifts nothing. */
const FADE: number = 0.0867;
/** From this corner after the rim on, the section looks at the head. */
const UNDER: number = 4;
/** The crus runs into the rim over this height. */
const SOFT: number = 0.0723;
/** Where the crus lifts the floor to this height under the rim, the foot goes back to this share of the way to the rim, for no wall is left. */
const WALL = { height: 0.1445, foot: 0.9 } as const;
/** Before the edge the mound of the helix still stands this share of its height over the head's skin. */
const SLOPE: number = 0.02;
/** The skin goes under that of the head this far outside the edge, and this deep there and under the edge. */
const DIVE = { aside: 0.0434, first: 0.04, last: 0.2023 } as const;

/**
 * Trace one radial section of the left ear at a turn, from the floor of the
 * concha over the helix or rooted margin into the buried back shell.
 *
 * Shared by `drawHumanEar` and `drawHumanEarHollow` so the hollow's outer wall
 * derives directly from the exact lofted back-shell geometry (including
 * `limitHumanOffset`, `rootHumanEar`, `grown` under-skin dive and corner
 * rounding).
 */
export function traceHumanEar(
  ear: IHumanEar,
  turn: number,
  { edge, out: outward, at: behind }: IRay,
  neighbours: readonly [IRay, IRay],
  atMiddle: number,
  centre: number,
  supplied: boolean,
): {
  readonly section: readonly AutoMovieVector3Tuple[];
  readonly outward: AutoMovieVector3Tuple;
  /** Tangent from the concha to the outer margin in the plane of the plate. */
  readonly across: AutoMovieVector3Tuple;
  readonly edge: AutoMovieVector3Tuple;
  readonly middleHeight: number;
  readonly low: number;
  readonly base: AutoMovieVector3Tuple;
  readonly rim: AutoMovieVector3Tuple;
  readonly root: number;
} {
  const { middle, wide, helix, crus } = ear;
  const base: AutoMovieVector3Tuple = ear.foot(turn);
  const rim: AutoMovieVector3Tuple = ear.rim(turn);
  const across = AutoMovieGeometrySolidVector.unit([edge[0] - rim[0], edge[1] - rim[1], 0]) ?? outward;
  // A supplied profile can report findings at any section. Read its
  // curves in plate order, even where the attached margin hides them.
  const measured = supplied ? ear.furrow(turn) : undefined;
  const floor = (
    [back, up]: readonly [number, number, number],
    height: number,
  ): AutoMovieVector3Tuple =>
    [back, up, keepUnderRim(wide, height + crus(back, up), rim![2])];
  const lost: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    0,
    1,
    (floor(base!, base![2])[2] - rim![2]) / (WALL.height * wide) + 1,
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
  if (supplied && (root < 0 || root > 1))
    throw new RangeError(`The ear attachment at turn ${turn} must lie between zero and one. Received ${root}.`);
  const low: number = Math.min(middle[2], base![2], atMiddle) - DEEP * wide;
  const end = (from: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const [back, up] = AutoMovieGeometrySolidVector.sub(
      from,
      AutoMovieGeometrySolidVector.scale(
        outward,
        limitHumanOffset(
          { at: from, out: outward },
          neighbours,
          ear.narrow * (from[2] - low),
        ),
      ),
    );
    return [back, up, low];
  };

  // The free edge carries the helix. On the head the skin runs out into that of the head instead.
  const free = (): readonly AutoMovieVector3Tuple[] => {
    const rawFurrow = measured ?? ear.furrow(turn);
    // Where the upper-anterior fossa enters the temple (`root > 0`), keep the
    // visible furrow outside the head skin so `head` cannot poke through inside
    // the anterior helix root before `rootHumanEar.seen` reaches 1.
    const floorLift: number = root > 0
      ? Math.max(0, ear.head(rawFurrow[0], rawFurrow[1]) + 0.03 * wide - rawFurrow[2])
        * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.5, root)
      : 0;
    const furrow: AutoMovieVector3Tuple = floorLift > 0
      ? [rawFurrow[0], rawFurrow[1], rawFurrow[2] + floorLift]
      : rawFurrow;
    const crest: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(edge!, AutoMovieGeometrySolidVector.scale(across, helix));
    const step: number = Math.min(
      INNER * helix,
      Math.max(0, edge![2] - furrow[2]),
    );
    const inward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(crest, furrow);
    const gentle: number = ear.scapha === undefined
      ? FLAT * (1 - step / (INNER * helix))
      : 1 - ear.scapha;
    return [
      furrow,
      AutoMovieGeometrySolidVector.sub(crest, [gentle * inward[0], gentle * inward[1], step]),
      crest,
      edge!,
      [edge![0], edge![1], edge![2] - OUTER * helix],
      behind!,
      end(behind!),
    ];
  };
  // On a free edge both root weights vanish. Projecting this part to the
  // skull can leave its domain for a long plate and contributes nothing.
  const margin = (): readonly AutoMovieVector3Tuple[] => {
    if (root === 0) return free();
    const span = AutoMovieGeometrySolidVector.sub(edge, rim);
    const on = (share: number): AutoMovieVector3Tuple => {
      const [back, up] = AutoMovieGeometrySolidVector.add(rim!, AutoMovieGeometrySolidVector.scale(span, share));
      return [back, up, ear.head(back, up)];
    };
    const stand: number = rim![2] - ear.head(rim![0], rim![1]);
    const atEdge: number = ear.head(edge[0], edge[1]);
    const over: number = edge[2] - atEdge;
    const ridge: number = over > 0 ? over * over / (over + FADE * wide) : 0;
    const [first, second, third]: AutoMovieVector3Tuple[] = RUN.map(
      ([share, part, rootShare]) =>
        AutoMovieGeometrySolidVector.add(on(share), [0, 0, part * stand + rootShare * ridge]),
    );
    const way: number = AutoMovieGeometrySolidVector.norm(span);
    const past: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(on(1 + DIVE.aside * wide / way), [
      0,
      0,
      DIVE.first * wide,
    ]);
    const under: AutoMovieVector3Tuple = [
      edge[0],
      edge[1],
      atEdge - DIVE.last * wide,
    ];
    const [back, up] = betweenHumanPoints(third!, past, 0.5);
    const slope: AutoMovieVector3Tuple = [
      back,
      up,
      ear.head(back, up) + SLOPE * ridge,
    ];
    const grown: readonly AutoMovieVector3Tuple[] = [
      first!,
      second!,
      third!,
      slope,
      past,
      under,
      [under[0], under[1], low],
    ];
    if (root === 1) return grown;
    const { seen, head } = rootHumanEar(turn, root);
    return free().map((point, k) =>
      betweenHumanPoints(point, grown[k]!, k < UNDER ? seen : head),
    );
  };
  const flat: number = Math.max(
    BEFORE.least,
    1 - BEFORE.ways * FOOT * wide / Math.max(FOOT * wide, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(start, [middle[0], middle[1], start[2]]))),
  );
  const bowl: readonly AutoMovieVector3Tuple[] = FLOOR.map((part) => {
    const share: number = flat * part;
    return floor(
      betweenHumanPoints(middle, start, share),
      middle[2] + share * share * (base![2] - middle[2]),
    );
  });
  const course: readonly AutoMovieVector3Tuple[] = [
    bowl.at(-1)!,
    foot,
    rim!,
    ...margin(),
  ];
  return {
    outward,
    across,
    edge: edge!,
    low,
    base: base!,
    rim: rim!,
    root,
    middleHeight: keepUnderRim(
      wide,
      centre,
      rim![2],
    ),
    section: [
      ...bowl,
      ...roundHumanCourse(course, [FOOT * wide, RIM * wide, FURROW * wide, TUBE * helix, TUBE * helix, TUBE * helix, TUBE * helix, BEHIND * wide]),
      betweenHumanPoints(course.at(-2)!, course.at(-1)!, 0.6),
      course.at(-1)!,
    ],
  };
}

/** The back of one section and its outward direction on the plate. */
interface IRay {
  readonly at: AutoMovieVector3Tuple;
  readonly edge: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
}

/** A height that runs into the rim of the concha instead of standing over it. */
function keepUnderRim(wide: number, height: number, rim: number): number {
  const over: number = height - rim;
  return rim + (over - AutoMovieGeometryMath.hypot(over, SOFT * wide)) / 2;
}
