import { AutoMovieCoreQuaternion as Quaternion } from "@automovie/core";
import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieMotionImport,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { positiveInteger } from "../../gltf/properties/positiveInteger";
import { motionNameMap } from "../motionNameMap";
import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";
import { bvhInput } from "./bvhInput";
import { readBvhJoints } from "./readBvhJoints";

/**
 * Preserve Frame Time and compose the declared intrinsic axes in channel order.
 * A change of basis B takes R to B R B^-1. A rotation about axis u therefore
 * becomes a rotation by the same angle about B u, prepared once per axis.
 */
export function readBvhMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IBvh,
): IAutoMovieMotionImport {
  const { metersPerUnit, maxValues, basis }: IAutoMovieMotionImport.IBvh = options;
  positiveInteger(maxValues, "BVH maxValues");
  if (!(metersPerUnit > 0 && Number.isFinite(metersPerUnit)))
    throw new Error("BVH metersPerUnit must be finite and positive.");
  if (basis !== undefined &&
      !(Math.abs(Math.hypot(basis.x, basis.y, basis.z, basis.w) - 1) <= 1e-4))
    throw new Error("BVH basis must be a unit quaternion.");
  const rotation: IAutoMovieQuaternion | undefined =
    basis === undefined ? undefined : Quaternion.normalize(basis);
  function convert(v: IAutoMovieVector3): IAutoMovieVector3 {
    return rotation === undefined ? v : Quaternion.rotateVector(rotation, v);
  }
  function point(v: IAutoMovieVector3): IAutoMovieVector3 {
    const p: IAutoMovieVector3 = convert({
      x: v.x * metersPerUnit,
      y: v.y * metersPerUnit,
      z: v.z * metersPerUnit,
    });
    if (!(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)))
      throw new Error("BVH point exceeds the metre range.");
    return p;
  }
  const input: IBvhInput = bvhInput(bytes);
  const joints: IBvhJoint[] = readBvhJoints(input, point);
  input.expect("MOTION");
  input.expect("Frames:");
  const frames: number = input.number();
  positiveInteger(frames, "BVH Frames");
  input.expect("Frame");
  input.expect("Time:");
  const step: number = input.number();
  const duration: number = (frames - 1) * step;
  if (!(step > 0 && Number.isFinite(duration)))
    throw new Error("BVH Frame Time must give an increasing finite clock.");
  const tracks: IAutoMovieTrack[] = [];
  let values: number = 0;
  let channels: number = 0;
  function track(
    node: string,
    path: "translation" | "rotation",
  ): IAutoMovieTrack {
    values += path === "rotation" ? 5 : 4;
    const result: IAutoMovieTrack = {
      channel: { kind: "node", node, path },
      interpolation: "linear",
      times: [],
      values: [],
    };
    tracks.push(result);
    return result;
  }
  for (const joint of joints) {
    channels += joint.position.length + joint.rotation.length;
    if (joint.position.length)
      joint.translationTrack = track(joint.node.id, "translation");
    if (joint.rotation.length)
      joint.rotationTrack = track(joint.node.id, "rotation");
  }
  if (channels === 0 || frames * channels > bytes.byteLength)
    throw new Error("BVH frame and channel counts do not fit the input.");
  if (frames * values > maxValues)
    throw new Error("BVH tracks exceed maxValues.");
  const turn: Record<"x" | "y" | "z", (angle: number) => IAutoMovieQuaternion> = {
    x: Quaternion.prepareAxisAngle(convert({ x: 1, y: 0, z: 0 })),
    y: Quaternion.prepareAxisAngle(convert({ x: 0, y: 1, z: 0 })),
    z: Quaternion.prepareAxisAngle(convert({ x: 0, y: 0, z: 1 })),
  };
  for (let frame: number = 0; frame < frames; ++frame) {
    const time: number = frame * step;
    for (const joint of joints) {
      if (joint.translationTrack !== undefined) {
        const delta: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        for (const axis of joint.position) delta[axis] = input.number();
        const offset: IAutoMovieVector3 = point(delta);
        const rest: IAutoMovieVector3 = joint.node.transform.translation;
        const x: number = rest.x + offset.x;
        const y: number = rest.y + offset.y;
        const z: number = rest.z + offset.z;
        if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)))
          throw new Error(`BVH translation overflow at frame ${frame}.`);
        joint.translationTrack.times.push(time);
        joint.translationTrack.values.push(x, y, z);
      }
      if (joint.rotationTrack !== undefined) {
        let q: IAutoMovieQuaternion | undefined;
        for (const axis of joint.rotation) {
          const spin: IAutoMovieQuaternion = turn[axis](input.number() % 360);
          q = q === undefined ? spin : Quaternion.multiply(q, spin);
        }
        joint.rotationTrack.times.push(time);
        joint.rotationTrack.values.push(q!.x, q!.y, q!.z, q!.w);
      }
    }
  }
  if (!input.done())
    throw new Error("BVH data follows the declared motion rows.");
  const nodes: IAutoMovieExternalMotionNodeInspection[] =
    joints.map(
      (joint: IBvhJoint): IAutoMovieExternalMotionNodeInspection => joint.node,
    );
  return {
    nodes,
    mapping: motionNameMap(nodes),
    takes: [{ id: "clip_0", name: null, duration, loop: "none", tracks }],
  };
}
