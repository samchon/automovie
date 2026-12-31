import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { copySeparation } from "../surface-gap/copySeparation";
import { turnPlaced } from "../surface-gap/turnPlaced";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationGap } from "./ISeparationGap";
import type { ISeparationPlane } from "./ISeparationPlane";
import type { ISeparationSet } from "./ISeparationSet";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { compareSeparationGaps } from "./compareSeparationGaps";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { placeSeparationPart } from "./placeSeparationPart";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { separateCores } from "./separateCores";
import { separateFromHalfSpace } from "./separateFromHalfSpace";
import { upperSum } from "./upperSum";

/**
 * Prepare the pairs of parts of several bodies whose separations a caller
 * asks for again and again.
 *
 * Every pair of two bodies counts, and within one body every pair that shares
 * no joint and no declared exclusion, as in MuJoCo
 * (`google-deepmind/mujoco@da8449a1`, Apache-2.0,
 * `src/engine/engine_collision_driver.c:546-553`). The nearest of a pair's
 * shapes speaks for it.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): which pairs of one
 * body are left out
 */
export function prepareSeparationSet(
  props: ISeparationSet.IProps,
): ISeparationSet {
  const parts: IPart[] = props.bodies.flatMap(({ bones, segments }, body) =>
    segments.filter(({ shapes }) => shapes.length > 0).map((
      { bone, shapes },
    ): IPart => {
      const index: number = bones.indexOf(bone);
      if (index < 0)
        throw new RangeError(`The placement of body ${body} has no bone ${bone}.`);
      const cores: ISeparationCore[] = [];
      const planes: ISeparationPlane[] = [];
      const ordered: (ISeparationCore | ISeparationPlane)[] = [];
      for (const shape of shapes)
        if (shape.kind === "half-space") {
          const { position, rotation } = shape.transform;
          const { x, y, z } = rotateVector(rotation, { x: 0, y: 1, z: 0 });
          planes.push({
            normal: Float64Array.of(x, y, z),
            height: x * position.x + y * position.y + z * position.z,
            position: Float64Array.of(position.x, position.y, position.z),
            turns: Float64Array.of(rotation.x, rotation.y, rotation.z, rotation.w),
          });
          ordered.push(planes[planes.length - 1]!);
        } else {
          const core = prepareSeparationCore(shape);
          cores.push(core);
          ordered.push(core);
        }
      const centre: Float64Array = new Float64Array(3);
      for (const core of cores)
        for (let k: number = 0; k < 3; ++k)
        centre[k]! += core.centre[k]! / cores.length;
      let reach: number = planes.length ? Infinity : 0;
      for (const core of cores) {
        const { vertices, radius, disc, centre } = core;
        const local = core.corners ?? core.offsets;
        const origin = core.origin ?? centre;
        for (let o: number = 0; o < vertices.length; o += 3) {
          // Round each magnitude away from the bone before taking its norm.
          const length = hypotBinary64(magnitude(0), magnitude(1), magnitude(2));
          const bound = length === 0 ? 0 : length + 4 * (Number.EPSILON * length + Number.MIN_VALUE);
          reach = Math.max(reach, upperSum(upperSum(bound, disc?.radius ?? 0), upperSum(radius, core.turnError ?? 0)));

          function magnitude(k: number): number {
            const value = vertices[o + k]!;
            if (!local) return Math.abs(value);
            return value < 0
              ? upperSum(-origin[k]!, -local[o + k]!)
              : upperSum(origin[k]!, local[o + k]!);
          }
        }
      }
      return {
        name: { body, bone, index, reach }, body, at: 7 * index, ordered, cores, planes, centre,
        around: planes.length ? Infinity : cores.reduce((most, core) => Math.max(most, core.reach +
          hypotBinary64(core.centre[0]! - centre[0]!, core.centre[1]! - centre[1]!, core.centre[2]! - centre[2]!)), 0),
      };
    }));
  const apart: readonly ReadonlySet<string>[] = props.bodies.map((
    { joints = [], collisionExclusions = [] },
  ) =>
    new Set([...joints.map(({ parent, child }) => [parent, child]), ...collisionExclusions.map((
      { a, b },
    ) => [a, b])]
      .flatMap(([a, b]) => [`${a}/${b}`, `${b}/${a}`])));
  const pairs: ISeparationSet.IPair[] = [];
  const firsts: number[] = [], seconds: number[] = [];
  for (const [i, first] of parts.entries())
    for (let j: number = i + 1; j < parts.length; ++j) {
      const second: IPart = parts[j]!;
      if (first.cores.length === 0 && second.cores.length === 0) continue;
      if (first.body === second.body &&
        (first.at === second.at ||
          apart[first.body]!.has(`${first.name.bone}/${second.name.bone}`))) continue;
      const gap: number | null = props.gap(first.name, second.name);
      if (gap === null) continue;
      pairs.push({ first: first.name, second: second.name, gap });
      firsts.push(i);
      seconds.push(j);
    }
  const work: ISeparationWorkspace = createSeparationWorkspace(
    parts.flatMap(({ cores }) => cores),
  );
  /** World centre of each part. */
  const centres: Float64Array = new Float64Array(3 * parts.length);
  const errors: Float64Array = new Float64Array(parts.length);
  /** World normal of the half space in hand. */
  const up: Float64Array = new Float64Array(3);
  const spare: ISeparation = createSeparation();

  function closer(
    first: IPart,
    second: IPart,
    placements: readonly Float64Array[],
    within: number,
  ): boolean {
    const one: Float64Array = placements[first.body]!, two: Float64Array = placements[second.body]!;
    for (const a of first.cores)
      for (const b of second.cores)
        if (
          separateCores(a, one, first.at, b, two, second.at, within, work, null)
        )
          return true;
    for (const plane of second.planes) {
      raise(plane, two, second.at);
      for (const a of first.cores)
        if (separateFromHalfSpace(a, one, first.at, plane, two, second.at, up, within, work, null))
          return true;
    }
    for (const plane of first.planes) {
      raise(plane, one, first.at);
      for (const b of second.cores)
        if (separateFromHalfSpace(b, two, second.at, plane, one, first.at, up, within, work, null))
          return true;
    }
    return false;
  }
  /** Read the nearest shapes of two parts. */
  function measure(
    first: IPart,
    second: IPart,
    placements: readonly Float64Array[],
    out: ISeparation,
  ): void {
    const one: Float64Array = placements[first.body]!, two: Float64Array = placements[second.body]!;
    let least: number = Infinity;
    let exact: ISeparationGap | undefined;
    const rank = first.cores.length * (second.cores.length + second.planes.length) +
      second.cores.length * first.planes.length > 1;
    // A strict comparison leaves an exact tie with the first declaration,
    // including when a half space precedes a finite shape.
    const intervals = rank && !first.planes.length && !second.planes.length;
    let floor = Infinity;
    let pendingA: ISeparationCore | undefined, pendingB: ISeparationCore | undefined;
    for (const a of first.ordered) {
      if ("normal" in a) {
        raise(a, one, first.at);
        for (const b of second.cores) consider(b, a, true);
        continue;
      }
      for (const b of second.ordered) {
        if ("normal" in b) {
          raise(b, two, second.at);
          consider(a, b, false);
          continue;
        }
        const candidate = intervals || exact ? spare : out;
        if (!separateCores(a, one, first.at, b, two, second.at, least, work, candidate, false, rank && !intervals))
          continue;
        if (intervals) {
          const low = work.certified ? work.sphere.near : -upperSum(-candidate.distance, work.under);
          const high = work.certified ? work.sphere.far : upperSum(candidate.distance, work.over);
          if (low >= least) continue;
          if (high < floor) {
            // A strictly better interval displaces the incumbent without
            // projecting either of them again. Only the last winner needs
            // exact witnesses. The upper end is the next strict cutoff.
            floor = low;
            least = high;
            exact = work.exact;
            if (work.certified) {
              pendingB = undefined;
              pendingA = undefined;
              copySeparation(candidate, out);
            } else {
              pendingA = a;
              pendingB = b;
            }
            continue;
          }
          // Overlapping intervals require a comparison at the incumbent's
          // resolved upper endpoint. Resolve the earlier pair first for ties.
          if (pendingA || !work.certified) {
            resolve();
            if (!separateCores(a, one, first.at, b, two, second.at, least, work, candidate, false, true))
              continue;
          }
          floor = work.certified ? work.sphere.near : candidate.distance;
        }
        if (exact && work.exact && work.sphere.far === least &&
          compareSeparationGaps(work.exact, exact) >= 0) continue;
        if (candidate === spare) copySeparation(spare, out);
        exact = work.exact;
        least = exact ? work.sphere.far : out.distance;
      }
    }
    resolve();

    function resolve(): void {
      if (!pendingA || !pendingB) return;
      separateCores(pendingA, one, first.at, pendingB, two, second.at, Infinity, work, out, false, true);
      floor = work.certified ? work.sphere.near : out.distance;
      exact = work.exact;
      least = exact ? work.sphere.far : out.distance;
      pendingB = undefined;
      pendingA = undefined;
    }

    function consider(core: ISeparationCore, plane: ISeparationPlane, reverse: boolean): void {
      const closer = reverse
        ? separateFromHalfSpace(core, two, second.at, plane, one, first.at, up, least, work, spare, rank)
        : separateFromHalfSpace(core, one, first.at, plane, two, second.at, up, least, work, spare, rank);
      if (!closer) return;
      if (exact && work.exact && work.sphere.far === least &&
        compareSeparationGaps(work.exact, exact) >= 0) return;
      exact = work.exact;
      least = exact ? work.sphere.far : spare.distance;
      if (!reverse) return copySeparation(spare, out);
      out.distance = spare.distance;
      out.only = spare.only;
      const { normal, pointA, pointB } = spare;
      Object.assign(out.normal, { x: -normal.x, y: -normal.y, z: -normal.z });
      Object.assign(out.pointA, pointB);
      Object.assign(out.pointB, pointA);
    }
  }
  /** Turn the normal of a half space into the world. */
  function raise({ normal }: ISeparationPlane, placed: Float64Array, at: number): void {
    turnPlaced(placed, at, 1, normal[0]!, normal[1]!, normal[2]!, up);
  }

  return {
    pairs,
    near(placements, band, excludes) {
      for (const [i, { body, at, centre, around }] of parts.entries()) {
        const frame = placements[body]!;
        placeSeparationPart(frame, at, centre, centres, 3 * i);
        // Two quaternion cross products, translation and norm roundings,
        // plus the construction of the enclosing radius and gradual underflow.
        const size = Math.abs(frame[at]!) + Math.abs(frame[at + 1]!) + Math.abs(frame[at + 2]!) +
          Math.abs(centre[0]!) + Math.abs(centre[1]!) + Math.abs(centre[2]!) + around;
        errors[i] = 64 * (Number.EPSILON * size + Number.MIN_VALUE);
      }
      const list: number[] = [];
      for (let pair: number = 0; pair < pairs.length; ++pair) {
        const i: number = firsts[pair]!, j: number = seconds[pair]!;
        const first: IPart = parts[i]!, second: IPart = parts[j]!;
        const bound: number = pairs[pair]!.gap + (typeof band === "number" ? band : band[pair]!);
        const x: number = centres[3 * i]! - centres[3 * j]!;
        const y: number = centres[3 * i + 1]! - centres[3 * j + 1]!;
        const z: number = centres[3 * i + 2]! - centres[3 * j + 2]!;
        const threshold: number = bound + errors[i]! + errors[j]!;
        if (
          Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) -
            first.around -
            second.around >
            threshold ||
          hypotBinary64(x, y, z) - first.around - second.around > threshold
        )
          continue;
        if (excludes?.(pairs[pair]!)) continue;
        if (closer(first, second, placements, bound)) list.push(pair);
      }
      return list;
    },
    read(pair, placements, out) {
      measure(parts[firsts[pair]!]!, parts[seconds[pair]!]!, placements, out);
    },
  };
}

interface IPart {
  readonly name: ISeparationSet.IPart;
  readonly body: number;
  /** First number of the bone in its body's placement. */
  readonly at: number;
  readonly ordered: readonly (ISeparationCore | ISeparationPlane)[];
  readonly cores: readonly ISeparationCore[];
  /** The boundary of each half space, in the bone's frame. */
  readonly planes: readonly ISeparationPlane[];
  /** A sphere around the cores. */
  readonly centre: Float64Array;
  readonly around: number;
}
