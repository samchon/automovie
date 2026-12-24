import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import { inverse, multiply, normalize } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { prepareSkinEvaluation } from "./prepareSkinEvaluation";
import { restoreSkinOffset } from "./restoreSkinOffset";

/**
 * Prepare a skin's corrective network: one rest displacement per vertex from
 * one set of posed bones.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/correctives_model.py`,
 * `CorrectivesMLP.forward`. Its units end in a rectifier, so a unit that stays
 * at or below zero moves nothing and its output row is skipped.
 *
 * A skin is measured in its own rest pose, which need not be the template's
 * bind pose, so the displacements are read against those at rest. TailorNet
 * (09e2830, `utils/geometry.py`, `unpose_garment`) solves a surface's rest
 * offsets under the model's own pose displacements for the same reason.
 *
 * The network was trained on displacements that its template's joints turn at
 * each template vertex, before the surface between them is read. A template's
 * triangle can span a whole joint, where the rotations of its corners differ by
 * most of the bend. A place inside it therefore takes the corners' displacements
 * as the pose has turned them, and the sum goes back to the rest through the
 * place's own blend, as `unpose_garment` takes a posed displacement back.
 * Mixed at rest and turned once, they would shrink by the blend's own shrinking.
 *
 * A trained network is not symmetric. Averaging it over the reflection group
 * (Yarotsky 2022, "Universal approximations of invariant maps by neural
 * networks", section 2.1) makes a skin that gives its reflected places bend
 * alike on both sides, without a step where the sides meet.
 *
 * @param mesh A mesh whose skin has correctives.
 * @param rest The skeleton's rest bones.
 * @param helpers The skeleton's helpers.
 * @returns The evaluator. Its buffer, `[x, y, z, ...]` in metres and zero away
 *   from `correctives.moved`, is valid until the next pose.
 */
export function prepareSkinCorrectives(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  helperPoses?: readonly IAutoMovieHelperPose[],
) => Float64Array {
  const skin: IAutoMovieMeshSkin = mesh.skin!;
  const correctives: IAutoMovieMeshSkinCorrectives = skin.correctives!;
  const { network, joints, swings, moved, places, reflection }: typeof correctives =
    correctives;
  const { hidden, output, blend }: typeof network = network;
  const restBones: IAutoMovieResolvedBones = indexResolvedBones(rest);
  const swingRests: IAutoMovieQuaternion[] = swings.map(
    (swing: IAutoMovieMeshSkinCorrectives.ISwing): IAutoMovieQuaternion =>
      inverse(
        multiply(
          inverse(rotationOf(restBones, swing.parent)),
          rotationOf(restBones, swing.bone),
        ),
      ),
  );
  // Only the template vertices a skin vertex follows need the turn to its rest
  // pose.
  const used: Uint8Array = new Uint8Array(network.vertices);
  for (let k: number = 0; k < places.columns.length; ++k)
    used[places.columns[k]!] = 1;
  const points: Int32Array = new Int32Array(
    used.reduce((sum: number, x: number): number => sum + x, 0),
  );
  for (let v: number = 0, at: number = 0; v < used.length; ++v)
    if (used[v] === 1) points[at++] = v;
  const turns: Float64Array = blendTurns();

  const inputs: Float64Array = new Float64Array(6 * joints.length);
  const raw: Float64Array = new Float64Array(3 * network.vertices);
  const atRest: Float64Array = new Float64Array(raw.length);
  const carried: Float64Array = new Float64Array(raw.length);
  const offsets: Float64Array = new Float64Array(mesh.positions.length);
  // The template's points ride the joints that carry them, and for the
  // reflected pose those of the other side.
  const sides: number = reflection === undefined ? 1 : 2;
  const turnPoints: ReturnType<typeof prepareSkinEvaluation> =
    prepareSkinEvaluation(carryPoints(), rest, helpers);
  const pointTurns: Float64Array = new Float64Array(9 * sides * points.length);
  const turnPlaces: ReturnType<typeof prepareSkinEvaluation> =
    prepareSkinEvaluation(mesh, rest, helpers);
  const placeTurns: Float64Array = new Float64Array(9 * moved.length);
  // The rest is its own reflection wherever the skin gives reflected places.
  run((bone) => rotationOf(restBones, bone));
  atRest.set(raw);

  return (posed, helperPoses): Float64Array => {
    const bones: IAutoMovieResolvedBones = indexResolvedBones(posed);
    turnPoints(posed, helperPoses)(undefined, pointTurns);
    turnPlaces(posed, helperPoses)(moved, placeTurns);
    for (let i: number = 0; i < moved.length; ++i)
      offsets.fill(0, 3 * moved[i]!, 3 * moved[i]! + 3);
    run((bone) => rotationOf(bones, bone));
    carry(0);
    for (let i: number = 0; i < moved.length; ++i) displace(i, 3 * moved[i]!);
    if (reflection !== undefined) {
      run((bone) => {
        const { x, y, z, w }: IAutoMovieQuaternion = rotationOf(
          bones,
          opposite(bone),
        );
        return { x: -x, y: -y, z, w };
      });
      carry(1);
      for (let i: number = 0; i < moved.length; ++i)
        displace(reflection[i]!, 3 * moved[i]!);
    }
    for (let i: number = 0; i < moved.length; ++i) {
      const at: number = 3 * moved[i]!;
      const x: number = offsets[at]!;
      const y: number = offsets[at + 1]!;
      const z: number = offsets[at + 2]!;
      offsets.fill(0, at, at + 3);
      restoreSkinOffset(placeTurns, 9 * i, x, y, z, offsets, at);
    }
    return offsets;
  };

  /**
   * Turn the displacements less those at rest to the skin's rest pose and on to
   * the pose. Those of the reflected pose, side 1, come out reflected back.
   */
  function carry(side: 0 | 1): void {
    const sign: number = side === 0 ? 1 : -1;
    for (let i: number = 0; i < points.length; ++i) {
      const p: number = 3 * points[i]!;
      const m: number = 9 * i;
      const n: number = 9 * (side * points.length + i);
      const x: number = raw[p]! - atRest[p]!;
      const y: number = raw[p + 1]! - atRest[p + 1]!;
      const z: number = raw[p + 2]! - atRest[p + 2]!;
      const u: number =
        turns[m]! * x + turns[m + 1]! * y + turns[m + 2]! * z;
      const v: number =
        turns[m + 3]! * x + turns[m + 4]! * y + turns[m + 5]! * z;
      const w: number =
        sign * (turns[m + 6]! * x + turns[m + 7]! * y + turns[m + 8]! * z);
      for (let k: number = 0; k < 3; ++k)
        carried[p + k] =
          pointTurns[n + 3 * k]! * u +
          pointTurns[n + 3 * k + 1]! * v +
          pointTurns[n + 3 * k + 2]! * w;
    }
  }

  /** Add one side's share of a place's posed displacement at a vertex. */
  function displace(row: number, to: number): void {
    const { starts, columns, values }: typeof places = places;
    const end: number = starts[row + 1]!;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let k: number = starts[row]!; k < end; ++k) {
      const share: number = values[k]!;
      const at: number = 3 * columns[k]!;
      x += share * carried[at]!;
      y += share * carried[at + 1]!;
      z += share * carried[at + 2]!;
    }
    offsets[to] = offsets[to]! + x / sides;
    offsets[to + 1] = offsets[to + 1]! + y / sides;
    offsets[to + 2] = offsets[to + 2]! + z / sides;
  }

  /** The used template vertices as a skin of the joints that carry them. */
  function carryPoints(): IAutoMovieMesh {
    const { carriers }: typeof correctives = correctives;
    let influences: number = 0;
    for (const v of points)
      influences =
        Math.max(influences, blend.starts[v + 1]! - blend.starts[v]!);
    const count: number = sides * points.length;
    const boneIndices: number[] = new Array<number>(count * influences).fill(0);
    const weights: number[] = new Array<number>(count * influences).fill(0);
    for (let i: number = 0; i < count; ++i) {
      const v: number = points[i % points.length]!;
      const start: number = blend.starts[v]!;
      for (let k: number = start; k < blend.starts[v + 1]!; ++k) {
        const at: number = influences * i + k - start;
        boneIndices[at] =
          blend.columns[k]! + (i < points.length ? 0 : carriers.length);
        weights[at] = blend.values[k]!;
      }
    }
    return {
      positions: new Array<number>(3 * count).fill(0),
      normals: null,
      uvs: null,
      indices: null,
      skin: {
        joints: sides === 1
          ? carriers
          : [...carriers, ...carriers.map(opposite)],
        ...(skin.rollHelpers === undefined ? {} : { rollHelpers: skin.rollHelpers }),
        influences: influences as IAutoMovieMeshSkin["influences"],
        boneIndices,
        weights,
      },
    };
  }

  /** The network's own displacements, in its template's bind pose. */
  function run(
    rotation: (bone: AutoMovieHumanoidBone) => IAutoMovieQuaternion,
  ): void {
    const turned: Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map();
    swings.forEach(
      (swing: IAutoMovieMeshSkinCorrectives.ISwing, i: number): void => {
        const world: IAutoMovieQuaternion = rotation(swing.bone);
        const turn: IAutoMovieQuaternion = multiply(
          swingRests[i]!,
          multiply(inverse(rotation(swing.parent)), world),
        );
        const { axis }: typeof swing = swing;
        // The twist that leaves the swing perpendicular to the axis, as
        // `readSegmentTwists` reads it.
        const x: number = turn.x * axis.x + turn.y * axis.y + turn.z * axis.z;
        const length: number = Math.hypot(x, turn.w);
        if (length === 0) return;
        turned.set(
          swing.bone,
          multiply(world, {
            x: (-x * axis.x) / length,
            y: (-x * axis.y) / length,
            z: (-x * axis.z) / length,
            w: turn.w / length,
          }),
        );
      },
    );
    joints.forEach(
      (joint: IAutoMovieMeshSkinCorrectives.IJoint, i: number): void => {
        const q: IAutoMovieQuaternion = normalize(
          multiply(
            multiply(
              joint.before,
              multiply(
                inverse(turned.get(joint.parent) ?? rotation(joint.parent)),
                turned.get(joint.bone) ?? rotation(joint.bone),
              ),
            ),
            joint.after,
          ),
        );
        const at: number = 6 * i;
        inputs[at] = -2 * (q.y * q.y + q.z * q.z);
        inputs[at + 1] = 2 * (q.x * q.y - q.w * q.z);
        inputs[at + 2] = 2 * (q.x * q.y + q.w * q.z);
        inputs[at + 3] = -2 * (q.x * q.x + q.z * q.z);
        inputs[at + 4] = 2 * (q.x * q.z - q.w * q.y);
        inputs[at + 5] = 2 * (q.y * q.z + q.w * q.x);
      },
    );
    raw.fill(0);
    for (let unit: number = 0; unit + 1 < hidden.starts.length; ++unit) {
      let z: number = 0;
      for (
        let k: number = hidden.starts[unit]!;
        k < hidden.starts[unit + 1]!;
        ++k
      )
        z += inputs[hidden.columns[k]!]! * hidden.values[k]!;
      if (z <= 0) continue;
      const end: number = output.starts[unit + 1]!;
      for (let k: number = output.starts[unit]!; k < end; ++k) {
        const at: number = output.columns[k]!;
        raw[at] = raw[at]! + z * output.values[k]!;
      }
    }
  }

  /** Each used template vertex's blended turn to the skin's rest pose and size, 3 x 3. */
  function blendTurns(): Float64Array {
    const out: Float64Array = new Float64Array(9 * points.length);
    for (let i: number = 0; i < points.length; ++i) {
      const v: number = points[i]!;
      const at: number = 9 * i;
      for (let k: number = blend.starts[v]!; k < blend.starts[v + 1]!; ++k) {
        const w: number =
          blend.values[k]! * (correctives.scales?.[blend.columns[k]!] ?? 1);
        const s: number = 4 * blend.columns[k]!;
        const x: number = correctives.turns[s]!;
        const y: number = correctives.turns[s + 1]!;
        const z: number = correctives.turns[s + 2]!;
        const r: number = correctives.turns[s + 3]!;
        out[at] = out[at]! + w * (1 - 2 * (y * y + z * z));
        out[at + 1] = out[at + 1]! + w * 2 * (x * y - r * z);
        out[at + 2] = out[at + 2]! + w * 2 * (x * z + r * y);
        out[at + 3] = out[at + 3]! + w * 2 * (x * y + r * z);
        out[at + 4] = out[at + 4]! + w * (1 - 2 * (x * x + z * z));
        out[at + 5] = out[at + 5]! + w * 2 * (y * z - r * x);
        out[at + 6] = out[at + 6]! + w * 2 * (x * z - r * y);
        out[at + 7] = out[at + 7]! + w * 2 * (y * z + r * x);
        out[at + 8] = out[at + 8]! + w * (1 - 2 * (x * x + y * y));
      }
    }
    return out;
  }
}

/**
 * The joint of the other side, or the joint itself on the midline.
 *
 * @todo Waits for the engine's one skin over joint identifiers, whose rig
 *   declares its mirror in `IAutoMovieRigSymmetry`. The partner then comes from
 *   that symmetry's `parts`, and the turn of the reflected pose from its plane
 *   and the two rest frames, in place of the name and of the plane z = 0. Until
 *   then every joint here is one of the named human bones, which carry their
 *   side as a prefix.
 */
function opposite<Joint extends AutoMovieSkinJoint>(joint: Joint): Joint {
  return joint.replace(/^(left|right)/u, (side) => (side === "left"
    ? "right"
    : "left")) as Joint;
}

function rotationOf(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieQuaternion {
  const found: IAutoMovieResolvedBone | undefined = bones[BONE_INDEX[bone]];
  if (found === undefined)
    throw new Error(`A skin's correctives read "${bone}", which the pose lacks.`);
  return found.worldRotation;
}
