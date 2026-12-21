import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieMotionImport,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { positiveInteger } from "../../gltf/properties/positiveInteger";
import { motionNameMap } from "../motionNameMap";
import { recordMotionReading } from "../recordMotionReading";
import type { IBvhChannel } from "./IBvhChannel";
import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";
import { bvhInput } from "./bvhInput";
import { readBvhJoints } from "./readBvhJoints";

/**
 * Preserve Frame Time and compose the declared intrinsic axes in channel order.
 * A position channel replaces that axis of the joint's `OFFSET`. A change of
 * basis B takes R to B R B^-1. A rotation about axis u therefore becomes a
 * rotation by the same angle about B u, prepared once per axis.
 *
 * Channels are sampled as in `TransformDataSampleFrame` of orangeduck's BVHView,
 * `bvhview.c` at cd7ba3330d. MIT License, Copyright (c) 2021 Daniel Holden.
 */
export function readBvhMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IBvh,
): IAutoMovieMotionImport {
  const { metersPerUnit, maxValues, basis }: IAutoMovieMotionImport.IBvh = options;
  positiveInteger(maxValues, "BVH maxValues");
  const validScale: boolean = metersPerUnit > 0;
  if (!validScale)
    throw new Error("BVH metersPerUnit must be finite and positive.");
  if (basis !== undefined &&
      Math.abs(Math.hypot(basis.x, basis.y, basis.z, basis.w) - 1) > 1e-4)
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
    // Detect overflow of scaled BVH point coordinates.
    if (Math.abs(p.x) === Infinity || Math.abs(p.y) === Infinity || Math.abs(p.z) === Infinity)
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
  // Detect overflow of the total BVH clip duration.
  if (step <= 0 || duration === Infinity)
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
    channels += joint.channels.length;
    if (joint.channels.some(({ kind }: IBvhChannel): boolean => kind === "position"))
      joint.translationTrack = track(joint.node.id, "translation");
    if (joint.channels.some(({ kind }: IBvhChannel): boolean => kind === "rotation"))
      joint.rotationTrack = track(joint.node.id, "rotation");
  }
  if (channels === 0 || frames * channels > bytes.byteLength)
    throw new Error("BVH frame and channel counts do not fit the input.");
  if (frames * values > maxValues)
    throw new Error("BVH tracks exceed maxValues.");
  for (let t: number = 0; t < tracks.length; ++t) {
    const item: IAutoMovieTrack = tracks[t]!;
    item.times = new Array<number>(frames);
    item.values = new Array<number>(
      frames *
        (item.channel.kind === "node" && item.channel.path === "rotation"
          ? 4
          : 3),
    );
  }
  const turn: Record<"x" | "y" | "z", (angle: number) => IAutoMovieQuaternion> = {
    x: Quaternion.prepareAxisAngle(convert({ x: 1, y: 0, z: 0 })),
    y: Quaternion.prepareAxisAngle(convert({ x: 0, y: 1, z: 0 })),
    z: Quaternion.prepareAxisAngle(convert({ x: 0, y: 0, z: 1 })),
  };
  const scratchPosition: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let frame: number = 0; frame < frames; ++frame) {
    const time: number = frame * step;
    const tOffset: number = frame * 3;
    const rOffset: number = frame * 4;
    for (let j: number = 0; j < joints.length; ++j) {
      const joint: IBvhJoint = joints[j]!;
      const hasTranslation: boolean = joint.translationTrack !== undefined;
      if (hasTranslation) {
        scratchPosition.x = joint.offset.x;
        scratchPosition.y = joint.offset.y;
        scratchPosition.z = joint.offset.z;
      }
      let q: IAutoMovieQuaternion | undefined;
      const jointChannels: readonly IBvhChannel[] = joint.channels;
      for (let c: number = 0; c < jointChannels.length; ++c) {
        const ch: IBvhChannel = jointChannels[c]!;
        const value: number = input.number();
        if (ch.kind === "position") scratchPosition[ch.axis] = value;
        else {
          const spin: IAutoMovieQuaternion = turn[ch.axis](value % 360);
          q = q === undefined ? spin : Quaternion.multiply(q, spin);
        }
      }
      if (hasTranslation) {
        const { x, y, z }: IAutoMovieVector3 = point(scratchPosition);
        const tr: IAutoMovieTrack = joint.translationTrack!;
        tr.times[frame] = time;
        tr.values[tOffset] = x;
        tr.values[tOffset + 1] = y;
        tr.values[tOffset + 2] = z;
      }
      if (joint.rotationTrack !== undefined) {
        const rt: IAutoMovieTrack = joint.rotationTrack;
        rt.times[frame] = time;
        rt.values[rOffset] = q!.x;
        rt.values[rOffset + 1] = q!.y;
        rt.values[rOffset + 2] = q!.z;
        rt.values[rOffset + 3] = q!.w;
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
    reading: recordMotionReading("bvh", bytes, {
      metersPerUnit,
      ...(basis === undefined ? {} : { basis: { ...basis } }),
    }),
    nodes,
    mapping: motionNameMap(nodes),
    takes: [{ id: "clip_0", name: null, duration, loop: "none", tracks }],
  };
}
