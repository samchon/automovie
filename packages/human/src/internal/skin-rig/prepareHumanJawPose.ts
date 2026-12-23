import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";

/**
 * Prepare the skin of a head whose jaw alone turns, for shapes that are read in
 * the pose and stored before the skin's turn.
 *
 * @param input The bound skin without targets, the skeleton at rest with its
 *   resolvers, and the vertices whose turn can be asked back.
 */
export function prepareHumanJawPose(input: {
  mesh: IAutoMovieMesh;
  skeleton: IAutoMovieSkeleton;
  restBones: readonly IAutoMovieResolvedBone[];
  resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[];
  follow: (pose: IAutoMoviePose) => IAutoMoviePose;
  vertices: Iterable<number>;
}): NonNullable<IHumanMouthTargetInput["jaw"]>["pose"] {
  const { mesh, skeleton, restBones, resolve, follow }: typeof input = input;
  const vertices: number[] = [...new Set(input.vertices)];
  const rows: Map<number, number> = new Map(
    vertices.map((v: number, row: number): [number, number] => [v, row]),
  );
  const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinJacobians> =
    AutoMovieGeometrySkinning.prepareSkinJacobians(mesh, restBones, skeleton.helpers);
  // The pose alone decides these offsets, whatever targets the skin carries.
  const offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, restBones, skeleton.helpers);
  return (
    flexion: number,
    targets: readonly (readonly [IAutoMovieMeshMorphTarget, number])[],
  ) => {
    const pose: IAutoMoviePose = follow({
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "jaw", flexion, abduction: 0, twist: 0 }],
    });
    const bones: readonly IAutoMovieResolvedBone[] = resolve(pose);
    const helpers: readonly IAutoMovieHelperPose[] | undefined = pose.helpers;
    // Most poses are only looked at, so the turns wait for the first shift.
    let turns: Float64Array | undefined;
    return {
      skin: AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, targets: targets.map(([target]): IAutoMovieMeshMorphTarget => target) },
        restBones,
        skeleton.helpers,
      )(
        bones,
        new Float64Array(mesh.positions.length),
        targets.map(([, weight]): number => weight),
        helpers,
        undefined,
        offsets?.(bones, helpers),
      ),
      // Cramer's rule on the turn's columns.
      turnBack: (v: number, shift: readonly number[], out: number[]): void => {
        turns ??= read(bones, vertices, new Float64Array(9 * vertices.length), helpers);
        const o: number = 9 * rows.get(v)!;
        const [a, b, c, d, e, f, g, h, i]: number[] = Array.from(turns.subarray(o, o + 9)) as number[];
        const x: number = e! * i! - f! * h!;
        const y: number = f! * g! - d! * i!;
        const z: number = d! * h! - e! * g!;
        const size: number = a! * x + b! * y + c! * z;
        const [p, q, r]: readonly number[] = shift;
        out[0] = (x * p! + (c! * h! - b! * i!) * q! + (b! * f! - c! * e!) * r!) / size;
        out[1] = (y * p! + (a! * i! - c! * g!) * q! + (c! * d! - a! * f!) * r!) / size;
        out[2] = (z * p! + (b! * g! - a! * h!) * q! + (a! * e! - b! * d!) * r!) / size;
      },
    };
  };
}
