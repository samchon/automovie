import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import { inverse, multiply, normalize } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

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
 * A trained network is not symmetric. Averaging it over the reflection group
 * (Yarotsky 2022, "Universal approximations of invariant maps by neural
 * networks", section 2.1) makes a skin that gives its reflected places bend
 * alike on both sides, without a step where the sides meet.
 *
 * @param correctives The network and the skin's binding to it.
 * @param rest The skeleton's rest bones.
 * @param vertexCount The skin's vertices.
 * @returns The evaluator. Its buffer, `[x, y, z, ...]` in metres and zero away
 *   from `correctives.moved`, is valid until the next pose.
 */
export function prepareSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  rest: readonly IAutoMovieResolvedBone[],
  vertexCount: number,
): (posed: readonly IAutoMovieResolvedBone[]) => Float64Array {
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
  const offsets: Float64Array = new Float64Array(3 * vertexCount);
  const shift: Float64Array = new Float64Array(3);
  // The rest is its own reflection wherever the skin gives reflected places.
  run((bone) => rotationOf(restBones, bone));
  atRest.set(raw);

  return (posed: readonly IAutoMovieResolvedBone[]): Float64Array => {
    const bones: IAutoMovieResolvedBones = indexResolvedBones(posed);
    run((bone) => rotationOf(bones, bone));
    carry();
    for (let i: number = 0; i < moved.length; ++i) {
      const at: number = 3 * moved[i]!;
      displace(i);
      offsets[at] = shift[0]!;
      offsets[at + 1] = shift[1]!;
      offsets[at + 2] = shift[2]!;
    }
    if (reflection === undefined) return offsets;
    run((bone) => {
      const { x, y, z, w }: IAutoMovieQuaternion = rotationOf(bones, opposite(bone));
      return { x: -x, y: -y, z, w };
    });
    carry();
    for (let i: number = 0; i < moved.length; ++i) {
      const at: number = 3 * moved[i]!;
      displace(reflection[i]!);
      offsets[at] = (offsets[at]! + shift[0]!) / 2;
      offsets[at + 1] = (offsets[at + 1]! + shift[1]!) / 2;
      offsets[at + 2] = (offsets[at + 2]! - shift[2]!) / 2;
    }
    return offsets;
  };

  /** Turn the displacements less those at rest to the skin's rest pose. */
  function carry(): void {
    for (let i: number = 0; i < points.length; ++i) {
      const p: number = 3 * points[i]!;
      const m: number = 9 * i;
      const x: number = raw[p]! - atRest[p]!;
      const y: number = raw[p + 1]! - atRest[p + 1]!;
      const z: number = raw[p + 2]! - atRest[p + 2]!;
      for (let k: number = 0; k < 3; ++k)
        carried[p + k] =
          turns[m + 3 * k]! * x +
          turns[m + 3 * k + 1]! * y +
          turns[m + 3 * k + 2]! * z;
    }
  }

  /** Write the displacement of one moved vertex's place to `shift`. */
  function displace(row: number): void {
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
    shift[0] = x;
    shift[1] = y;
    shift[2] = z;
  }

  /** The network's own displacements, in its template's bind pose. */
  function run(rotation: (bone: AutoMovieHumanoidBone) => IAutoMovieQuaternion): void {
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

  /** Each used template vertex's blended turn to the skin's rest pose, 3 x 3. */
  function blendTurns(): Float64Array {
    const out: Float64Array = new Float64Array(9 * points.length);
    for (let i: number = 0; i < points.length; ++i) {
      const v: number = points[i]!;
      const at: number = 9 * i;
      for (let k: number = blend.starts[v]!; k < blend.starts[v + 1]!; ++k) {
        const w: number = blend.values[k]!;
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

/** The bone of the other side, or the bone itself on the midline. */
function opposite(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  return bone.replace(/^(left|right)/u, (side) => (side === "left" ? "right" : "left")) as AutoMovieHumanoidBone;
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
