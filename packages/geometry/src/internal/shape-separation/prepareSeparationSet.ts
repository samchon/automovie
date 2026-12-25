import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationSet } from "./ISeparationSet";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { placeSeparationPart } from "./placeSeparationPart";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { separateCores } from "./separateCores";
import { separateFromHalfSpace } from "./separateFromHalfSpace";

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
      const planes: Float64Array[] = [];
      for (const shape of shapes)
        if (shape.kind === "half-space") {
          const { position, rotation } = shape.transform;
          const { x, y, z } = rotateVector(rotation, { x: 0, y: 1, z: 0 });
          planes.push(Float64Array.of(x, y, z, x * position.x + y * position.y + z * position.z));
        } else cores.push(prepareSeparationCore(shape));
      const centre: Float64Array = new Float64Array(3);
      for (const core of cores)
        for (let k: number = 0; k < 3; ++k)
        centre[k]! += core.centre[k]! / cores.length;
      let reach: number = planes.length ? Infinity : 0;
      for (const { vertices, radius, disc } of cores)
        for (let o: number = 0; o < vertices.length; o += 3)
          reach = Math.max(reach, hypotBinary64(vertices[o]!, vertices[o + 1]!, vertices[o + 2]!) + (disc === null ? 0 : disc.radius) + radius);
      return {
        name: { body, bone, index, reach }, body, at: 7 * index, cores, planes, centre,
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
  const plane: Float64Array = new Float64Array(4);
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
    for (const local of second.planes) {
      raise(local, two, second.at);
      for (const a of first.cores)
        if (separateFromHalfSpace(a, one, first.at, plane, within, work, null))
          return true;
    }
    for (const local of first.planes) {
      raise(local, one, first.at);
      for (const b of second.cores)
        if (separateFromHalfSpace(b, two, second.at, plane, within, work, null))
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
    for (const a of first.cores)
      for (const b of second.cores)
        if (
          separateCores(a, one, first.at, b, two, second.at, least, work, out)
        )
          least = out.distance;
    for (const local of second.planes) {
      raise(local, two, second.at);
      for (const a of first.cores)
        if (separateFromHalfSpace(a, one, first.at, plane, least, work, out))
          least = out.distance;
    }
    for (const local of first.planes) {
      raise(local, one, first.at);
      for (const b of second.cores) {
        if (
          !separateFromHalfSpace(b, two, second.at, plane, least, work, spare)
        )
          continue;
        least = spare.distance;
        out.distance = least;
        out.only = spare.only;
        const { normal, pointA, pointB } = spare;
        Object.assign(out.normal, { x: -normal.x, y: -normal.y, z: -normal.z });
        Object.assign(out.pointA, pointB);
        Object.assign(out.pointB, pointA);
      }
    }
  }
  /** Place a half space in the world. */
  function raise(local: Float64Array, placed: Float64Array, at: number): void {
    placeSeparationPart(placed, at, local, plane, 0);
    for (let k: number = 0; k < 3; ++k) plane[k]! -= placed[at + k]!;
    plane[3] =
      local[3]! + plane[0]! * placed[at]! + plane[1]! * placed[at +
      1]! + plane[2]! * placed[at +
      2]!;
  }

  return {
    pairs,
    near(placements, band, excludes) {
      for (const [i, { body, at, centre }] of parts.entries())
        placeSeparationPart(placements[body]!, at, centre, centres, 3 * i);
      const list: number[] = [];
      for (let pair: number = 0; pair < pairs.length; ++pair) {
        const i: number = firsts[pair]!, j: number = seconds[pair]!;
        const first: IPart = parts[i]!, second: IPart = parts[j]!;
        const bound: number = pairs[pair]!.gap + (typeof band === "number" ? band : band[pair]!);
        const x: number = centres[3 * i]! - centres[3 * j]!;
        const y: number = centres[3 * i + 1]! - centres[3 * j + 1]!;
        const z: number = centres[3 * i + 2]! - centres[3 * j + 2]!;
        if (
          Math.sqrt(x * x + y * y + z * z) - first.around - second.around >= bound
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
  readonly cores: readonly ISeparationCore[];
  /** The normal and the offset of each half space, in the bone's frame. */
  readonly planes: readonly Float64Array[];
  /** A sphere around the cores. */
  readonly centre: Float64Array;
  readonly around: number;
}
