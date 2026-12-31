import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import { subtract } from "../vectors/vector3/subtract";
import type { ISpan } from "./ISpan";
import { edgeAcross } from "./edgeAcross";
import { spanInOwnAxes } from "./spanInOwnAxes";
import { spanSolid } from "./spanSolid";
import { thinEdge } from "./thinEdge";

/**
 * Prepare into how many even parts a movement of a solid has to be divided, so that its marks join.
 *
 * Along each axis of the solid a part counts as a share of the edge that shows its width there, and the three
 * shares make up a length of at most 1. A ball so moves by at most that edge in every direction, and the ridge
 * between two rows is as low as its outline between two corners. Across a thin width a part goes at most half of
 * it, so the solid still covers half of its last place.
 *
 * The middle moves evenly while the solid turns at an even rate about one axis `u`. Two things add up along an
 * axis `e` of the solid:
 *
 * - The way of the middle along `e`. While `e` turns, its end stays within `sin(u, e) * (1 - cos(turn / 2))` of
 *   the chord between its first and last place. So the way along it is at most the greater one of both ends and
 *   this share of the whole way.
 * - The way of a point `p` about the middle, which is the turn times `u x p` in the axes of the solid throughout.
 *
 * A turn about its own axis does not move a round solid, so only the tilt of that axis counts for it.
 */
export function preparePassingParts(
  solid: IAutoMovieRigSolid,
): (
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
  within: AutoMovieGeometrySurfaceMarks.IBox | null,
) => number {
  if (solid.kind === "terrain") return () => 1;
  const { least, most }: ISpan = spanInOwnAxes(solid, spanSolid(solid));
  const half: readonly number[] = most.map((value, axis) => (value - least[axis]!) / 2);
  const widest: number = 2 * Math.max(...half);
  // Without an extent nothing is pressed.
  if (widest <= 0) return () => 1;
  const edges: readonly number[] = half.map((value) =>
    Math.min(edgeAcross(2 * value, widest), thinEdge(2 * value, widest)));
  const { rotation }: IAutoMovieRigidTransform = solid.transform;
  const middle: IAutoMovieVector3 = rotateVector(rotation, {
    x: (least[0]! + most[0]!) / 2,
    y: (least[1]! + most[1]!) / 2,
    z: (least[2]! + most[2]!) / 2,
  });
  const reach: number = hypotBinary64(half[0]!, half[1]!, half[2]!);
  const edgesOf: (movement: IMovement) => number = prepareEdges(solid, half, edges);

  return (from, to, within) => {
    const a: IAutoMovieVector3 = add(from.position, rotateVector(from.rotation, middle));
    const b: IAutoMovieVector3 = add(to.position, rotateVector(to.rotation, middle));
    const way: IAutoMovieVector3 = subtract(b, a);
    const length: number = hypotBinary64(way.x, way.y, way.z);
    if (within !== null) {
      // An arc of up to half a turn leaves its chord by at most half of the chord.
      const pad: number = reach + length / 2;
      if (
        Math.max(a.x, b.x) + pad < within.min.x || Math.min(a.x, b.x) - pad > within.max.x ||
        Math.max(a.y, b.y) + pad < within.min.y || Math.min(a.y, b.y) - pad > within.max.y ||
        Math.max(a.z, b.z) + pad < within.min.z || Math.min(a.z, b.z) - pad > within.max.z
      )
        return 1;
    }
    const before: IAutoMovieQuaternion = inverse(multiply(from.rotation, rotation));
    const after: IAutoMovieQuaternion = inverse(multiply(to.rotation, rotation));
    const { x, y, z, w }: IAutoMovieQuaternion = multiply(before, inverse(after));
    const sine: number = hypotBinary64(x, y, z);
    return Math.max(1, Math.ceil(edgesOf({
      first: rotateVector(before, way),
      last: rotateVector(after, way),
      length,
      angle: 2 * atan2Binary64(sine, Math.abs(w)),
      about: sine === 0 ? { x: 0, y: 0, z: 0 } : { x: x / sine, y: y / sine, z: z / sine },
      bow: (length * (sine * sine)) / (1 + Math.abs(w)),
    })));
  };
}

/** The way of the middle of a solid and its turn, in the axes of the solid. */
interface IMovement {
  /** The way in the axes before the turn, metres. */
  readonly first: IAutoMovieVector3;

  /** The way in the axes after the turn, metres. */
  readonly last: IAutoMovieVector3;

  /** Length of the way, metres. */
  readonly length: number;

  /** The turn, radians, up to half a turn. */
  readonly angle: number;

  /** Unit axis of the turn, or zero without one. */
  readonly about: IAutoMovieVector3;

  /** By how much the way along an axis square to `about` can exceed that at both ends, metres. */
  readonly bow: number;
}

/** Prepare by how many edges a solid moves at most, over all of its axes. */
function prepareEdges(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
  half: readonly number[],
  edges: readonly number[],
): (movement: IMovement) => number {
  if (solid.kind === "sphere") return ({ length }) => length / edges[0]!;
  if (solid.kind === "capsule" || solid.kind === "cylinder") {
    // The ends of the axis of a capsule carry its whole surface. A cylinder has a rim about each of them.
    const rim: number = solid.kind === "capsule" ? 0 : solid.radius;
    return ({ first, last, angle, about, bow }) => {
      const tilt: number = hypotBinary64(about.x, about.z);
      const across: number = Math.max(hypotBinary64(first.x, first.z), hypotBinary64(last.x, last.z));
      const along: number = Math.max(Math.abs(first.y), Math.abs(last.y));
      return hypotBinary64(
        (across + tilt * (bow + angle * solid.halfLength)) / edges[0]!,
        (along + tilt * (bow + angle * rim)) / edges[1]!,
      );
    };
  }
  const [p, q, r]: readonly number[] = half;
  return ({ first, last, angle, about, bow }) => {
    const [x, y, z]: readonly number[] = [Math.abs(about.x), Math.abs(about.y), Math.abs(about.z)];
    return hypotBinary64(
      (Math.max(Math.abs(first.x), Math.abs(last.x)) + bow * hypotBinary64(y!, z!) + angle * (y! * r! + z! * q!)) / edges[0]!,
      (Math.max(Math.abs(first.y), Math.abs(last.y)) + bow * hypotBinary64(z!, x!) + angle * (z! * p! + x! * r!)) / edges[1]!,
      (Math.max(Math.abs(first.z), Math.abs(last.z)) + bow * hypotBinary64(x!, y!) + angle * (x! * q! + y! * p!)) / edges[2]!,
    );
  };
}
