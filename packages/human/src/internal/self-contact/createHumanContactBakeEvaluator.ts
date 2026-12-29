import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { listLinkParents } from "../skin-rig/listLinkParents";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import type { IHumanFoldedLimb } from "./IHumanFoldedLimb";
import { foldHumanLimbs } from "./foldHumanLimbs";
import { pressHumanLimb } from "./pressHumanLimb";

/**
 * Prepare the flesh of the limbs that a hinge folds together, for any of its angles.
 *
 * Both limbs are laid flat on the plane that halves the angle (`pressHumanLimb`). A point keeps the
 * clearance from that plane, or its place before it where it stands closer in the rest pose.
 * So the rest pose moves nothing, however the hinge is bent in it, and the shift grows from zero.
 */
export function createHumanContactBakeEvaluator(
  { positions, normals, indices, skin, carriers, vertexRegions, clearance, rig, jobs }: IHumanContactBakeContext,
): (jobIndex: number, angle: number) => IHumanContactSampleResult {
  const { rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const parents: ReadonlyMap<string, string | null> = listLinkParents(rig.rig);
  const mesh: IAutoMovieMesh = {
    positions: positions as unknown as number[],
    normals: normals as unknown as number[] | null,
    indices: indices as unknown as number[] | null,
    uvs: null,
    skin,
  };
  const pose: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> = AutoMovieGeometrySkinning.prepareSkinMeshInto(
    mesh,
    rest,
  );
  const placed: Float64Array = new Float64Array(positions.length);
  // Preparing the offsets reads the whole mesh, and every joint has the same.
  let offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined;
  const skinned = (
    bones: readonly IAutoMovieResolvedBone[],
    vertices: Int32Array,
    matrices?: Float64Array,
  ): Float64Array => {
    const moved: Float64Array | undefined = skin.correctives &&
      (offsets ??= AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest))(bones);
    pose(bones, placed, undefined, vertices, moved, matrices);
    const points: Float64Array = new Float64Array(3 * vertices.length);
    vertices.forEach((v, i) =>
      points.set(placed.subarray(3 * v, 3 * v + 3), 3 * i),
    );
    return points;
  };
  const bonesAt = (
    bone: string,
    angle: number,
  ): readonly IAutoMovieResolvedBone[] =>
    place([{ coordinate: { of: bone, axis: "flexion" }, value: angle }]).bones;
  const byName = new Map(rest.map(({ bone }, index) => [bone, index]));
  const farthest = new Map<string, { way: number; position: IAutoMovieResolvedBone["worldPosition"] }>();
  let indexed = false;
  const find = (
    bones: readonly IAutoMovieResolvedBone[],
    name: string,
  ): IAutoMovieResolvedBone => bones[byName.get(name)!]!;

  // A pair can share its stationary limb with several hinges. Index
  // membership on first motion and skin each required rest region once.
  type Limb = IHinge["limbs"][number];
  const regions = new Map<number, number[]>();
  const limbsByRegion = new Map<number, Limb>();
  function restLimb(region: number): Limb {
    const known = limbsByRegion.get(region);
    if (known) return known;
    const vertices = Int32Array.from(regions.get(region)!);
    regions.delete(region);
    const limb = { vertices, points: skinned(rest, vertices) };
    limbsByRegion.set(region, limb);
    return limb;
  }

  const hinges: (IHinge | undefined)[] = [];
  const hingeOf = (job: number): IHinge => (hinges[job] ??=
    prepareHinge(jobs[job]!));
  function prepareHinge(
    { bone, pair: [turned, other] }: IHumanContactBakeJob,
  ): IHinge {
    const open: IHinge["open"] = [
      find(rest, bone),
      find(rest, carriers[other]!),
    ];
    if (!indexed) {
      const moving = new Set(jobs.map((job) => job.bone));
      for (const { pair } of jobs)
        for (const member of pair) regions.set(member, []);
      for (let v = 0; v < vertexRegions.length; ++v) regions.get(vertexRegions[v]!)?.push(v);
      // Keep the first child at the greatest positive distance, in rest order.
      for (const { bone: child, worldPosition: position } of rest) {
        const parent = parents.get(child);
        if (parent === undefined || parent === null || !moving.has(parent)) continue;
        const at = find(rest, parent).worldPosition;
        const way = V.distance([position.x, position.y, position.z], [at.x, at.y, at.z]);
        if (way > (farthest.get(parent)?.way ?? 0)) farthest.set(parent, { way, position });
      }
      indexed = true;
    }
    return {
      open,
      end: farthest.get(bone)?.position,
      limbs: [restLimb(turned), restLimb(other)],
    };
  }

  return (jobIndex: number, angle: number): IHumanContactSampleResult => {
    const { bone, rest: still }: IHumanContactBakeJob = jobs[jobIndex]!;
    if (angle === still)
      return { vertices: new Int32Array(0), shifts: new Float64Array(0) };
    const { open, end, limbs }: IHinge = hingeOf(jobIndex);
    const bones: readonly IAutoMovieResolvedBone[] = bonesAt(bone, angle);
    const folded: ReturnType<typeof foldHumanLimbs> = foldHumanLimbs(open, find(bones, bone), end);
    if (!folded)
      return { vertices: new Int32Array(0), shifts: new Float64Array(0) };
    const moves: { readonly vertex: number; readonly shift: AutoMovieVector3Tuple }[] = [];
    limbs.forEach(({ vertices, points }, k) => {
      const limb: IHumanFoldedLimb = folded[k]!;
      const stays: Float64Array = Float64Array.from(vertices, (_, i) =>
        Math.min(
          clearance,
          V.dot(
            V.sub(
              [points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!],
              limb.joint,
            ),
            limb.rest,
          ),
        ),
      );
      const matrices: Float64Array = new Float64Array(9 * vertices.length);
      const shifts: Float64Array | null = pressHumanLimb(
        skinned(bones, vertices, matrices),
        limb,
        stays,
      );
      if (!shifts) return;
      vertices.forEach((vertex, i) => {
        const shift: AutoMovieVector3Tuple = [
          shifts[3 * i]!,
          shifts[3 * i + 1]!,
          shifts[3 * i + 2]!,
        ];
        if (shift.some((value) => value !== 0))
          moves.push({ vertex, shift: unpose(matrices, 9 * i, shift) });
      });
    });
    moves.sort((a, b) => a.vertex - b.vertex);
    return {
      vertices: Int32Array.from(moves, ({ vertex }) => vertex),
      shifts: Float64Array.from(moves.flatMap(({ shift }) => shift)),
    };
  };
}

/** Take a shift of a posed point back to the rest pose by Cramer's rule. A point whose matrix is flat does not move. */
function unpose(
  matrices: Float64Array,
  base: number,
  shift: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map((
    k,
  ): AutoMovieVector3Tuple =>
    [matrices[base + k]!, matrices[base + 3 + k]!, matrices[base + 6 + k]!]);
  const [bc, ca, ab]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
    V.cross(b!, c!),
    V.cross(c!, a!),
    V.cross(a!, b!),
  ];
  const size: number = V.dot(a!, bc);
  return size === 0
    ? [0, 0, 0]
    : [
        V.dot(shift, bc) / size,
        V.dot(shift, ca) / size,
        V.dot(shift, ab) / size,
      ];
}

/** A hinge in the rest pose, with the points of both limbs. */
interface IHinge {
  readonly open: readonly [turned: IAutoMovieResolvedBone, other: IAutoMovieResolvedBone];
  readonly end: IAutoMovieResolvedBone["worldPosition"] | undefined;
  readonly limbs: readonly { readonly vertices: Int32Array; readonly points: Float64Array }[];
}
