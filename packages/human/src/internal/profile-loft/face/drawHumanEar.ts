import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanEar } from "./IHumanEar";

type P2 = readonly [back: number, up: number];

const DETAIL: number = 1.6;
/** Points of a sketch: up the back edge and down the front one. */
const POINTS: number = 52;
/** Middle of the auricle in which all sketches lie one in another: shares of the breadth at its height, and of the length. */
const MIDDLE = { across: 0.45, along: 0.5 } as const;
/** Sketches on the face as shares of the way from the middle to the turn round the edge. */
const FACE: readonly number[] = [0.15, 0.3, 0.44, 0.57, 0.68, 0.78, 0.87, 0.94, 1];
/** Turns of the sketches round the edge from the face to the rear, in degrees, and the depth of the edge against its thickness. */
const TURNS: readonly number[] = [30, 60, 90, 120, 150, 180];
const EDGE: number = 0.55;
const INSET: number = 0.4;
const RIM: number = 80;
/** The helix is off the head where it stands this far over it, in millimetres. */
const FLANK: number = 6;
/** Sketches on the rear, and those of the root under the skin of the head with their depths under the tragion in millimetres. */
const REAR: readonly number[] = [0.88, 0.76, 0.66];
const ROOT: readonly (readonly [share: number, deep: number])[] = [[0.52, 9], [0.34, 15]];
const END: number = 18;
/** The edge grows out of the head where the rear of the auricle would lie in it, and is free where that lies this far off the head, in millimetres. */
const FREE: number = 2.5;
/**
 * Where the edge grows out of the head, the skin of the auricle goes on past it.
 * It runs out into the skin of the head over the slope, and further out it
 * dives under that skin this steeply. The auricle's own relief ends within the
 * hold. The nearer the edge is to coming free, the less it runs on and out.
 * Millimetres.
 */
const PAST: number = 8;
const SLOPE: number = 6;
const HOLD: number = 3;
const DIVE: number = 0.7;
const GROWN: number = 4;
/** That skin runs straight ahead. It fades where the front edge leans over by this much to twice as much ahead for each millimetre up. */
const LEAN: number = 0.5;

/**
 * Draw the left ear in sketches round its middle. They widen over the face, turn
 * round the edge and narrow over the rear into the head, so the skin runs round
 * the whole edge alike.
 *
 * @param skin How far the skin of the head stands out at a place back and up on the ear's axes.
 */
export function drawHumanEar(
  { from, to, span, face, rear, rolled, helix, thickness, place }: IHumanEar, skin: (back: number, up: number) => number,
): AutoMovieGeometryLoftAssembly.ISketch {
  const height: number = from + MIDDLE.along * (to - from);
  const [before, behind] = span(height);
  const middle: P2 = [before + MIDDLE.across * (behind - before), height];
  const rim: readonly IHumanEar.IHelix[] = Array.from({ length: RIM }, (_, i) => helix(i / (RIM - 1)));
  /** How far the helix at the nearest place stands off the head. */
  const lift = (at: P2): number => {
    const { at: [back, up], crest } = rim.reduce((one, other) => Math.hypot(other.at[0] - at[0], other.at[1] - at[1]) < Math.hypot(one.at[0] - at[0], one.at[1] - at[1]) ? other : one);
    return crest - thickness - skin(back, up);
  };
  const edge: readonly IEdge[] = Array.from({ length: POINTS }, (_, i): IEdge => {
    const turn: number = 2 * (i + 0.5) / POINTS;
    const along: number = (1 - Math.cos(Math.PI * turn)) / 2;
    const up: number = from + along * (to - from);
    const [front, back] = span(up);
    const out: P2 = [turn < 1 ? back : front, up];
    const rolls: number = rolled(turn < 1 ? "back" : "front", up);
    /** Where the front of the helix stands on the head, its flank runs out into the head's skin. */
    const flank: number = turn < 1 ? 0 : rolls * smoothHumanShare(1 - lift(out) / FLANK);
    const roll: number = rolls - flank;
    // Under the helix the plate ends in the middle of the rim.
    const way: number = Math.hypot(out[0] - middle[0], out[1] - middle[1]);
    const inset: number = 1 - roll * INSET * thickness / way;
    const at: P2 = [middle[0] + inset * (out[0] - middle[0]), middle[1] + inset * (out[1] - middle[1])];
    const lean: number = (span(up + 1)[0] - span(up - 1)[0]) / 2;
    // The rear edge is free, and so are the top and the bottom, where the front edge leans over.
    const root: number = turn < 1 ? 0 : flank + (1 - rolls) * smoothHumanShare(1 - (rear(...at) - skin(...at)) / FREE) * smoothHumanShare(2 - Math.abs(lean) / LEAN);
    return { at, far: Math.hypot(at[0] - middle[0], at[1] - middle[1]), root };
  });
  const endOf = ({ far, root }: IEdge): number => far + root * PAST;
  /** The place at a distance from the middle, along the straight line to the edge and on past it. */
  const at = ({ at: rim, far }: IEdge, off: number): P2 => {
    const [share, past]: [number, number] = [Math.min(1, off / far), Math.max(0, off - far)];
    return [middle[0] + share * (rim[0] - middle[0]) - past, middle[1] + share * (rim[1] - middle[1])];
  };
  /** A place on the face or, by a share, on the rear. Past the edge it runs out into the head's skin. */
  const lay = (side: IEdge, off: number, share: number): AutoMovieVector3Tuple => {
    const past: number = off - side.far;
    const p: P2 = at(side, off);
    const held: P2 = past > 0 ? at(side, side.far + HOLD * (1 - Math.exp(-past / HOLD))) : p;
    const own: number = (1 - share) * face(...held) + share * rear(...held);
    if (past <= 0) return place(...p, own);
    // However short the way past the edge is, it ends in the head.
    const slope: number = SLOPE * side.root;
    const kept: number = 1 - Math.min(1, GROWN * side.root) * (1 - smoothHumanShare(1 - past / slope));
    return place(...p, kept * own + (1 - kept) * (skin(...p) - DIVE * Math.max(0, past - slope) - share * thickness));
  };
  const deep: number = EDGE * thickness;
  const rows: AutoMovieVector3Tuple[][] = [
    ...FACE.map((share) => edge.map((side) => lay(side, share * (endOf(side) - deep), 0))),
    ...TURNS.map((degrees) => {
      const turn: number = degrees * Math.PI / 180;
      return edge.map((side) => lay(side, endOf(side) - deep * (1 - Math.sin(turn)), (1 - Math.cos(turn)) / 2));
    }),
    ...REAR.map((share) => edge.map((side) => lay(side, share * endOf(side), 1))),
    ...ROOT.map(([share, down]) => edge.map((side) => place(...at(side, share * endOf(side)), -down))),
  ];
  return { detail: DETAIL, rows, start: place(...middle, face(...middle)), end: place(...middle, -END) };
}

/** One point of the edge. */
interface IEdge {
  readonly at: P2;
  /** Its distance from the middle. */
  readonly far: number;
  /** How far the edge grows out of the head there. */
  readonly root: number;
}
