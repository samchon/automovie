import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieMotionImport,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { positiveInteger } from "../../gltf/properties/positiveInteger";
import { quaternionLength } from "../../gltf/scene/quaternionLength";
import { recordMotionReading } from "../recordMotionReading";
import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";
import { bvhInput } from "./bvhInput";
import { readBvhJoints } from "./readBvhJoints";
import { readBvhRows } from "./readBvhRows";

/**
 * Fallback interval in seconds (30 Hz, the Biovision BVH standard sample rate)
 * used only when a file states a non-positive, non-finite, or overflowing
 * `Frame Time`, always accompanied by a `Frame Time` finding.
 */
const FRAME_TIME: number = 1 / 30;

/**
 * Preserve Frame Time and compose the declared intrinsic axes in channel order.
 * A position channel replaces that axis of the joint's `OFFSET`, and an absent axis
 * of a scale is one. A change of basis B takes R to B R B^-1. A rotation about axis u therefore becomes a
 * rotation by the same angle about B u, prepared once per axis.
 *
 * A file whose rows cannot be read gives its joints without a clip. Findings say what
 * was not read. The format gives its joints names and no meaning, so nothing is declared.
 *
 * @reference [BVHView](https://github.com/orangeduck/BVHView): the sampling of channels
 */
export function readBvhMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IBvh,
): IAutoMovieMotionImport {
  const { metersPerUnit, maxValues, basis }: IAutoMovieMotionImport.IBvh = options;
  positiveInteger(maxValues, "BVH maxValues");
  const validScale: boolean =
    Number.isFinite(metersPerUnit) && metersPerUnit > 0;
  if (!validScale)
    throw new Error("BVH metersPerUnit must be finite and positive.");
  const findings: IAutoMovieMotionImport.IFinding[] = [];
  const turns: boolean =
    basis !== undefined &&
    quaternionLength([basis.x, basis.y, basis.z, basis.w], 0) !== null;
  if (basis !== undefined && !turns)
    findings.push({
      path: "options.basis",
      reason: "The quaternion names no rotation. The file's own axes were kept.",
    });
  const rotation: IAutoMovieQuaternion | undefined = turns
    ? Quaternion.normalize(basis!)
    : undefined;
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
    if (
      Math.abs(p.x) === Infinity ||
      Math.abs(p.y) === Infinity ||
      Math.abs(p.z) === Infinity
    )
      throw new ImportFault("BVH point", "It exceeds the metre range.");
    return p;
  }
  const input: IBvhInput = bvhInput(bytes, findings);
  const joints: IBvhJoint[] = readBvhJoints(input, point, findings);

  function readClip(): IAutoMovieClip[] {
    input.expect("Frames:");
    const frames: number | null = takePart(
      findings,
      (): number => {
        const declared: number = input.number();
        positiveInteger(declared, "Frames");
        return declared;
      },
      null,
      "The rows were counted instead.",
    );
    input.expect("Frame");
    input.expect("Time:");
    const step: number = takePart(
      findings,
      (): number => {
        const declared: number = input.number();
        if (!(Number.isFinite(declared) && declared > 0))
          throw new ImportFault("Frame Time", `${declared} gives no clock.`);
        return declared;
      },
      FRAME_TIME,
      "Thirty rows a second were assumed.",
    );
    const tracks: IAutoMovieTrack[] = readBvhRows({
      input,
      joints,
      frames,
      step,
      maxValues,
      point,
      axes: [
        convert({ x: 1, y: 0, z: 0 }),
        convert({ x: 0, y: 1, z: 0 }),
        convert({ x: 0, y: 0, z: 1 }),
      ],
      findings,
    });
    if (tracks.length === 0)
      throw new ImportFault(
        "MOTION",
        "No whole row moves a joint by a known channel.",
      );
    const { times }: IAutoMovieTrack = tracks[0]!;
    if (times[times.length - 1] === Infinity) {
      findings.push({
        path: "Frame Time",
        reason: `${step} seconds for each row exceed any clock. Thirty rows a second were assumed.`,
      });
      for (const track of tracks)
        track.times =
          times.map((_: number, row: number): number => row * FRAME_TIME);
    }
    return [
      {
        id: "clip_0",
        name: null,
        duration: tracks[0]!.times[times.length - 1]!,
        loop: "none",
        tracks,
      },
    ];
  }
  const takes: IAutoMovieClip[] = takePart(
    findings,
    readClip,
    [],
    "The file gives its joints without a clip.",
  );
  const nodes: IAutoMovieExternalMotionNodeInspection[] =
    joints.map(
      (joint: IBvhJoint): IAutoMovieExternalMotionNodeInspection => joint.node,
    );
  return {
    reading: recordMotionReading(
      "bvh",
      bytes,
      {
        metersPerUnit,
        ...(basis === undefined ? {} : { basis: { ...basis } }),
      },
      [],
      findings,
    ),
    nodes,
    declared: { pairs: [], channels: [], gaze: null },
    takes,
  };
}
