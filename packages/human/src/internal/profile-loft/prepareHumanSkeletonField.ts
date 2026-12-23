import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

/**
 * Prepare the map from the skeleton a preset is drawn on to another one.
 *
 * Each line between two rig points of a part turns, moves and stretches as a
 * bone does. A part on a single joint that no such line reaches, like the head,
 * moves with its joint. A place follows the bones whose drawn skin lies nearest
 * to it. All parts take the same map, so two of them that share one skin still
 * share it on every skeleton.
 *
 * @param joints Joints of the other skeleton. The left side counts, and the right one reflects it.
 * @returns The new place of a point.
 */
export function prepareHumanSkeletonField(
  { parts, joints: drawn }: Pick<IHumanLoftPreset, "parts" | "joints">,
  joints: IHumanLoftPreset["joints"],
): (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const bones: IBone[] = [];
  const single = ({ path }: IHumanLoftPart): boolean => path.every(({ joint }) => joint === path[0]!.joint);
  const reached: Set<string> = new Set(
    Object.values(parts).filter((part) => !single(part)).flatMap(({ path }) => path.map(({ joint }) => joint)));
  for (const name of Object.keys(parts)) {
    const { path, symmetric } = parts[name]!;
    const alone: boolean = single(parts[name]!);
    // A nail follows the bone of its digit.
    if (alone && reached.has(path[0]!.joint)) continue;
    const at = (from: IHumanLoftPreset["joints"], i: number): AutoMovieVector3Tuple =>
      V.add(from[path[i]!.joint]!, path[i]!.offset ?? NONE);
    const skin: readonly AutoMovieVector3Tuple[] = placeHumanLoftPart(parts[name]!, drawn).rows.flat();
    const own: (Omit<IBone, "tube"> & { readonly skin: AutoMovieVector3Tuple[] })[] = [];
    // A joint alone neither turns nor stretches.
    if (alone) own.push({ a: at(drawn, 0), start: at(joints, 0), from: UP, to: UP, long: 0, stretch: 1, skin: [] });
    else for (let i = 1; i < path.length; ++i) {
      const [a, b] = [at(drawn, i - 1), at(drawn, i)];
      const line: AutoMovieVector3Tuple = V.sub(b, a);
      const drawnLength: number = V.norm(line);
      const from: AutoMovieVector3Tuple = V.scale(line, 1 / drawnLength);
      const last: Omit<IBone, "tube"> | undefined = own.at(-1);
      // The end of a digit hangs on its last joint and goes on like the bone before it.
      const free: boolean = path[i]!.joint === path[i - 1]!.joint;
      const next: AutoMovieVector3Tuple = V.sub(at(joints, i), at(joints, i - 1));
      const to: AutoMovieVector3Tuple = free ? turn(from, last!.from, last!.to) : V.scale(next, 1 / V.norm(next));
      own.push({
        a, start: at(joints, i - 1), from, to, long: drawnLength, stretch: free ? 1 : V.norm(next) / drawnLength, skin: [],
      });
    }
    for (const point of skin) {
      const nearest: (typeof own)[number] = own.reduce((best, bone) => (away(point, bone) < away(point, best) ? bone : best));
      nearest.skin.push(point);
    }
    for (const { skin: points, ...line } of own) {
      if (!points.length) continue;
      const bone: IBone = { ...line, tube: tubeOf(line, points) };
      bones.push(bone);
      if (symmetric === "around") continue;
      const { middle, first, second } = bone.tube;
      bones.push({
        ...bone, a: reflect(bone.a), start: reflect(bone.start), from: reflect(bone.from), to: reflect(bone.to),
        tube: { ...bone.tube, middle: reflect(middle), first: reflect(first), second: reflect(second) },
      });
    }
  }
  return (point) => {
    let [x, y, z, total] = [0, 0, 0, 0];
    for (const bone of bones) {
      const off: AutoMovieVector3Tuple = V.sub(point, bone.a);
      const ahead: number = V.dot(off, bone.from);
      const { middle, first, second, radius } = bone.tube;
      const across: AutoMovieVector3Tuple = V.sub(off, middle);
      const beyond: number = Math.max(0, -ahead, ahead - bone.long) / radius;
      const aside: number = Math.hypot(V.dot(across, first), V.dot(across, second)) - 1;
      const weight: number = AutoMovieGeometryMath.pow(1 + aside * aside + beyond * beyond, -FALL);
      const side: AutoMovieVector3Tuple = turn(V.combine([[1, off], [-ahead, bone.from]]), bone.from, bone.to);
      const place: AutoMovieVector3Tuple = V.combine([[1, bone.start], [1, side], [bone.stretch * ahead, bone.to]]);
      x += weight * place[0];
      y += weight * place[1];
      z += weight * place[2];
      total += weight;
    }
    return [x / total, y / total, z / total];
  };
}

/** A line between two rig points, and the drawn skin that lies nearest to it. */
interface IBone {
  readonly a: AutoMovieVector3Tuple;
  readonly start: AutoMovieVector3Tuple;
  /** Unit way of the line on the drawn skeleton and on the other one. */
  readonly from: AutoMovieVector3Tuple;
  readonly to: AutoMovieVector3Tuple;
  readonly long: number;
  readonly stretch: number;
  readonly tube: ITube;
}

/**
 * The oval tube that a bone's drawn skin fills. The distance from it changes
 * smoothly everywhere. That from single points of the skin would dent the
 * other skin round each of them.
 */
interface ITube {
  /** From the start of the bone to the middle of the tube, across the line. */
  readonly middle: AutoMovieVector3Tuple;
  /** Two ways across the line. The products of a place with them have the length one on the tube. */
  readonly first: AutoMovieVector3Tuple;
  readonly second: AutoMovieVector3Tuple;
  /** Mean radius, which measures the way beyond the ends of the bone. */
  readonly radius: number;
}

/** How fast a bone loses its say with the distance from its skin, counted in its radii. */
const FALL: number = 4;

/** The oval whose points spread across a line as the points of its skin do. */
function tubeOf({ a, from }: Pick<IBone, "a" | "from">, skin: readonly AutoMovieVector3Tuple[]): ITube {
  const lead: AutoMovieVector3Tuple = Math.abs(from[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u: AutoMovieVector3Tuple = V.unit(V.combine([[1, lead], [-V.dot(lead, from), from]]))!;
  const v: AutoMovieVector3Tuple = V.cross(from, u);
  const flat: [number, number][] = skin.map((point) => {
    const off: AutoMovieVector3Tuple = V.sub(point, a);
    return [V.dot(off, u), V.dot(off, v)];
  });
  const mean = (value: (point: [number, number]) => number): number =>
    flat.reduce((sum, point) => sum + value(point), 0) / flat.length;
  const [x, y]: [number, number] = [mean((point) => point[0]), mean((point) => point[1])];
  // The points of a circle spread along each axis by half the square of its radius.
  const spread = (i: 0 | 1, j: 0 | 1): number => 2 * mean((point) => (point[i] - [x, y][i]!) * (point[j] - [x, y][j]!));
  const round: number = (spread(0, 0) + spread(1, 1)) / 2;
  // Skin that lies in one line still has a little breadth.
  const [xx, xy, yy]: [number, number, number] = [spread(0, 0) + 0.01 * round, spread(0, 1), spread(1, 1) + 0.01 * round];
  const low: number = Math.sqrt(xx);
  const rest: number = Math.sqrt(yy - xy * xy / xx);
  return {
    middle: V.combine([[x, u], [y, v]]), radius: Math.sqrt(round),
    first: V.scale(u, 1 / low), second: V.combine([[-xy / (xx * rest), u], [1 / rest, v]]),
  };
}

const NONE: AutoMovieVector3Tuple = [0, 0, 0];
const UP: AutoMovieVector3Tuple = [0, 1, 0];

/** Distance of a point from a line between two rig points. */
function away(point: AutoMovieVector3Tuple, { a, from, long }: Pick<IBone, "a" | "from" | "long">): number {
  const off: AutoMovieVector3Tuple = V.sub(point, a);
  const ahead: number = Math.min(long, Math.max(0, V.dot(off, from)));
  return V.norm(V.combine([[1, off], [-ahead, from]]));
}

/** Turn a vector the shortest way that brings one unit vector onto another. */
function turn(
  v: AutoMovieVector3Tuple, from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = V.add(from, to);
  return V.combine([[1, v], [-V.dot(v, sum) / (1 + V.dot(from, to)), sum], [2 * V.dot(v, from), to]]);
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-x, y, z];
}
