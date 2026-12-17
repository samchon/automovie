import { AutoMovieCoreSkinning } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperDriver,
  IAutoMovieHelperDriverPose,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * Bound each body driver example's helper articulation by the first fold it
 * makes in the bound rest skin, keeping mirrored drivers mirrored.
 *
 * A driver's weights are one on an example at the example's pose and zero on
 * the others (`IAutoMovieHelperDriver`), so the example's helper articulation
 * is exactly what its driver adds there. Applied with every bone at rest, it
 * moves each rest vertex `x` by `d(x)`. Along the straight path
 * `x + t d(x)`, a triangle with rest edges `e1`, `e2` and edge motions `a1`,
 * `a2` keeps its side of its rest normal `n = e1 × e2` while
 * `n · (e1 + t a1) × (e2 + t a2) > 0`, a quadratic in `t` whose smallest
 * positive root is the step that degenerates it. Smith and Schaefer bound a
 * step by the smallest such root over the mesh, and libigl keeps `MARGIN` of
 * it.
 *
 * Own: a corrective that folds the rest skin by itself folds every pose its
 * driver mixes it into, and the laws carried from another body
 * (`deriveHumanBodyRig`) cannot promise this body's skin and weights stay
 * unfolded. Each example therefore keeps the share `min(1, MARGIN t*)` of its
 * articulation, `t*` the smallest root over the triangles it moves: its
 * angles, slides and scale departures from one shrink together. A turn bends
 * the path a share scales along, so the share is bounded again on the scaled
 * articulation until its own straight path keeps the margin; the share only
 * shrinks, and a small enough share moves the skin along a straight enough
 * path, so this ends. An example clear of folds keeps its articulation
 * exactly. Drivers named `left…` and `right…` with as many examples are one
 * mirrored pair, and both keep the smaller share at each example, so the rig
 * stays the mirror image its laws derive. Immature: it bounds each example
 * on the rest skin alone, not the posed skin its source joint turns, nor
 * mixes of examples between them.
 *
 * References: J. Smith and S. Schaefer, "Bijective parameterization with free
 * boundaries", ACM Transactions on Graphics 34(4), 2015, doi:10.1145/2766947.
 *
 * @param props.mesh The bound rest skin, with its final quantized weights.
 * @param props.restBones The resolved rest skeleton.
 * @param props.helpers Every helper the skin's palette names.
 * @param props.jointAxes Clinical axes the helpers' sources resolve with.
 * @param props.drivers The body drivers to bound.
 * @returns The drivers in order; a driver whose examples all keep their
 *   articulation is the same object, as is each such example.
 */
export function boundHumanBodyDrivers(props: {
  mesh: IAutoMovieMesh;
  restBones: readonly IAutoMovieResolvedBone[];
  helpers: readonly IAutoMovieHelperBone[];
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  drivers: readonly IAutoMovieHelperDriver[];
}): IAutoMovieHelperDriver[] {
  const { mesh, restBones, helpers, drivers } = props;
  const skin: IAutoMovieMesh["skin"] = mesh.skin;
  const indices: ArrayLike<number> | null = mesh.indices;
  if (skin === null || indices === null)
    throw new Error("boundHumanBodyDrivers needs a skinned, indexed mesh.");
  const count: number = mesh.positions.length / 3;
  const stride: number = skin.influences ?? 4;

  // The vertices each helper moves: those it weighs and those its child
  // helpers weigh.
  const slots: Map<AutoMovieSkinJoint, number> = new Map(
    skin.joints.map(
      (joint: AutoMovieSkinJoint, slot: number): [AutoMovieSkinJoint, number] => [
        joint,
        slot,
      ],
    ),
  );
  const weighed: (number[] | undefined)[] = new Array<number[] | undefined>(
    skin.joints.length,
  );
  for (const helper of helpers) {
    const slot: number | undefined = slots.get(helper.bone);
    if (slot !== undefined) weighed[slot] = [];
  }
  for (let v: number = 0; v < count; ++v)
    for (let k: number = stride * v; k < stride * v + stride; ++k) {
      if (!(skin.weights[k]! > 0)) continue;
      const list: number[] | undefined = weighed[skin.boneIndices[k]!];
      if (list !== undefined && list.at(-1) !== v) list.push(v);
    }
  const children: Map<AutoMovieSkinJoint, AutoMovieSkinJoint[]> = new Map();
  for (const helper of helpers) {
    const list: AutoMovieSkinJoint[] | undefined = children.get(helper.parent);
    if (list === undefined) children.set(helper.parent, [helper.bone]);
    else list.push(helper.bone);
  }
  const moved: Uint8Array = new Uint8Array(count);
  const local: Int32Array = new Int32Array(count).fill(-1);

  /**
   * Each example's share of its driver. The driver's examples move only the
   * vertices its helpers weigh, so only the triangles touching them are
   * skinned and read.
   */
  function sharesOf(driver: IAutoMovieHelperDriver): Float64Array {
    const shares: Float64Array = new Float64Array(driver.poses.length).fill(1);
    const touched: number[] = [];
    const visit = (joint: AutoMovieSkinJoint): void => {
      const slot: number | undefined = slots.get(joint);
      for (const v of (slot === undefined ? undefined : weighed[slot]) ?? [])
        if (moved[v] === 0) {
          moved[v] = 1;
          touched.push(v);
        }
      for (const child of children.get(joint) ?? []) visit(child);
    };
    for (const example of driver.poses)
      for (const pose of example.helpers) visit(pose.bone);
    const corners: number[] = [];
    const vertices: number[] = [];
    for (let t: number = 0; t < indices!.length; t += 3) {
      const a: number = indices![t]!;
      const b: number = indices![t + 1]!;
      const c: number = indices![t + 2]!;
      if (moved[a] === 0 && moved[b] === 0 && moved[c] === 0) continue;
      for (const v of [a, b, c]) {
        if (local[v]! < 0) {
          local[v] = vertices.length;
          vertices.push(v);
        }
        corners.push(local[v]!);
      }
    }
    for (const v of touched) moved[v] = 0;
    for (const v of vertices) local[v] = -1;
    if (corners.length === 0) return shares;

    const positions: number[] = new Array<number>(3 * vertices.length);
    const boneIndices: number[] = new Array<number>(stride * vertices.length);
    const weights: number[] = new Array<number>(stride * vertices.length);
    vertices.forEach((v: number, i: number): void => {
      for (let k: number = 0; k < 3; ++k)
        positions[3 * i + k] = mesh.positions[3 * v + k]!;
      for (let k: number = 0; k < stride; ++k) {
        boneIndices[stride * i + k] = skin!.boneIndices[stride * v + k]!;
        weights[stride * i + k] = skin!.weights[stride * v + k]!;
      }
    });
    const part: IAutoMovieMesh = {
      positions,
      normals: null,
      uvs: null,
      indices: corners,
      skin: {
        joints: skin!.joints,
        rollHelpers: skin!.rollHelpers,
        boneIndices,
        weights,
        method: skin!.method,
        ...(skin!.influences === undefined ? {} : { influences: skin!.influences }),
      },
    };
    const place: ReturnType<typeof AutoMovieCoreSkinning.prepareSkinMeshInto> =
      AutoMovieCoreSkinning.prepareSkinMeshInto(
        part,
        restBones,
        helpers,
        props.jointAxes,
      );
    const rest: Float64Array = place(
      restBones,
      new Float64Array(3 * vertices.length),
    );
    const posed: Float64Array = new Float64Array(3 * vertices.length);
    /** The smallest step along `articulation`'s straight path that degenerates a triangle. */
    const firstFold = (
      articulation: readonly IAutoMovieHelperPose[],
    ): number => {
      place(restBones, posed, undefined, articulation);
      let step: number = Infinity;
      for (let t: number = 0; t < corners.length; t += 3)
        step = Math.min(
          step,
          degenerateAt(rest, posed, 3 * corners[t]!, 3 * corners[t + 1]!, 3 * corners[t + 2]!),
        );
      return step;
    };
    driver.poses.forEach((
      example: IAutoMovieHelperDriverPose,
      k: number,
    ): void => {
      if (example.helpers.length === 0) return;
      let share: number = 1;
      let articulation: readonly IAutoMovieHelperPose[] = example.helpers;
      for (;;) {
        const bound: number = MARGIN * firstFold(articulation);
        if (bound >= 1) break;
        share *= bound;
        articulation = example.helpers.map(
          (pose: IAutoMovieHelperPose): IAutoMovieHelperPose => scaled(pose, share),
        );
      }
      shares[k] = share;
    });
    return shares;
  }

  const shares: Float64Array[] = drivers.map(sharesOf);
  const named: Map<string, number> = new Map(
    drivers.map(
      (driver: IAutoMovieHelperDriver, i: number): [string, number] => [
        driver.name,
        i,
      ],
    ),
  );
  return drivers.map(
    (driver: IAutoMovieHelperDriver, i: number): IAutoMovieHelperDriver => {
      const mirror: string | null = driver.name.startsWith("left")
        ? `right${driver.name.slice(4)}`
        : driver.name.startsWith("right")
          ? `left${driver.name.slice(5)}`
          : null;
      const partner: number | undefined =
        mirror === null ? undefined : named.get(mirror);
      const own: Float64Array = shares[i]!;
      const other: Float64Array | undefined =
        partner === undefined || shares[partner]!.length !== own.length
          ? undefined
          : shares[partner];
      let changed: boolean = false;
      const poses: IAutoMovieHelperDriverPose[] = driver.poses.map(
        (
          example: IAutoMovieHelperDriverPose,
          k: number,
        ): IAutoMovieHelperDriverPose => {
          const share: number = Math.min(own[k]!, other?.[k] ?? 1);
          if (share >= 1) return example;
          changed = true;
          return {
            ...example,
            helpers: example.helpers.map(
              (pose: IAutoMovieHelperPose): IAutoMovieHelperPose => scaled(pose, share),
            ),
          };
        },
      );
      return changed ? { ...driver, poses } : driver;
    },
  );
}

/**
 * Derived: the share of the step to the first fold an example keeps. libigl
 * starts its flip-avoiding line search at `min(1, 0.8 t*)`, `t*` the
 * smallest step that degenerates a triangle
 * (`include/igl/flip_avoiding_line_search.cpp` at commit
 * 989049ca7197f8cce2b7ea6f33cbe17019db0d74, MPL-2.0; read for its constant,
 * not ported).
 */
const MARGIN: number = 0.8;

/** A helper articulation with its angles, slide and scale departure scaled by `share`. */
function scaled(
  pose: IAutoMovieHelperPose,
  share: number,
): IAutoMovieHelperPose {
  const result: IAutoMovieHelperPose = {
    bone: pose.bone,
    flexion: pose.flexion === null ? null : share * pose.flexion,
    abduction: pose.abduction === null ? null : share * pose.abduction,
    twist: pose.twist === null ? null : share * pose.twist,
  };
  if (pose.translation !== undefined)
    result.translation =
      pose.translation === null
        ? null
        : {
            x: share * pose.translation.x,
            y: share * pose.translation.y,
            z: share * pose.translation.z,
          };
  if (pose.scale !== undefined)
    result.scale =
      pose.scale === null
        ? null
        : {
            x: 1 + share * (pose.scale.x - 1),
            y: 1 + share * (pose.scale.y - 1),
            z: 1 + share * (pose.scale.z - 1),
          };
  return result;
}

/**
 * The smallest positive step `t` at which the triangle at offsets `a`, `b`,
 * `c` of `rest`, moved toward `posed`, turns edge-on to its rest normal;
 * infinity when it never does or has no rest area.
 */
function degenerateAt(
  rest: Float64Array,
  posed: Float64Array,
  a: number,
  b: number,
  c: number,
): number {
  const ux: number = rest[b]! - rest[a]!;
  const uy: number = rest[b + 1]! - rest[a + 1]!;
  const uz: number = rest[b + 2]! - rest[a + 2]!;
  const vx: number = rest[c]! - rest[a]!;
  const vy: number = rest[c + 1]! - rest[a + 1]!;
  const vz: number = rest[c + 2]! - rest[a + 2]!;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  const c0: number = nx * nx + ny * ny + nz * nz;
  if (!(c0 > 0)) return Infinity;
  // Edge motions: each vertex's move less the first vertex's.
  const dx: number = posed[a]! - rest[a]!;
  const dy: number = posed[a + 1]! - rest[a + 1]!;
  const dz: number = posed[a + 2]! - rest[a + 2]!;
  const px: number = posed[b]! - rest[b]! - dx;
  const py: number = posed[b + 1]! - rest[b + 1]! - dy;
  const pz: number = posed[b + 2]! - rest[b + 2]! - dz;
  const qx: number = posed[c]! - rest[c]! - dx;
  const qy: number = posed[c + 1]! - rest[c + 1]! - dy;
  const qz: number = posed[c + 2]! - rest[c + 2]! - dz;
  // n · ((u + t p) × (v + t q)) = c0 + c1 t + c2 t².
  const c1: number =
    nx * (uy * qz - uz * qy + py * vz - pz * vy) +
    ny * (uz * qx - ux * qz + pz * vx - px * vz) +
    nz * (ux * qy - uy * qx + px * vy - py * vx);
  const c2: number =
    nx * (py * qz -
      pz * qy) +
      ny * (pz * qx -
      px * qz) +
      nz * (px * qy -
      py * qx);
  if (c2 === 0) return c1 < 0 ? -c0 / c1 : Infinity;
  const discriminant: number = c1 * c1 - 4 * c2 * c0;
  if (discriminant < 0) return Infinity;
  // The two roots without cancellation: q / c2 and c0 / q.
  const q: number = -0.5 * (c1 + (c1 < 0 ? -1 : 1) * Math.sqrt(discriminant));
  let root: number = Infinity;
  for (const r of [q / c2, c0 / q]) if (r > 0 && r < root) root = r;
  return root;
}
