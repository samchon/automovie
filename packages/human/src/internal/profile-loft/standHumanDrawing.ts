import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanSternoclavicularOf } from "../arm/sternoclavicular/humanSternoclavicularOf";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";

/**
 * Stand a person on the joints a body is drawn on, so its skin is the drawing.
 *
 * The drawing names most joints. The jaw takes the hinge axis of the face's own
 * landmarks. The clavicle meets the breastbone at the person's own notch. The
 * others, the middle of the foot and the last joints of the toes, keep the way
 * that the other skeleton gives them between the drawn joints beside them.
 * ESTIMATE: no survey relates them to the drawn joints.
 *
 * @param bones Bones of a person of the same names, in the calibration frame:
 *   millimetres forward, up and left.
 * @returns The same bones on the drawn joints. The right side reflects the left.
 */
export function standHumanDrawing(
  { joints, landmarks, parts }: Pick<IHumanLoftPreset, "joints" | "landmarks" | "parts">,
  bones: readonly IAutoMovieHumanCalibrationBone[],
): IAutoMovieHumanCalibrationBone[] {
  const known: Map<string, AutoMovieVector3Tuple> = new Map(bones.map(({ bone, position }) => [bone, turn(position)]));
  const placed: Map<string, AutoMovieVector3Tuple> = new Map(Object.entries(joints));
  const read = (from: ReadonlyMap<string, AutoMovieVector3Tuple>, name: string): AutoMovieVector3Tuple => {
    const value: AutoMovieVector3Tuple | undefined = from.get(name);
    if (!value) throw new RangeError(`Missing joint: ${name}`);
    return value;
  };
  /** Carry a place of the known skeleton along the bone from one joint to another. */
  const beside = (from: string, to: readonly [known: AutoMovieVector3Tuple, drawn: AutoMovieVector3Tuple]) => {
    const [a, b] = [read(known, from), read(placed, from)];
    const [line, own] = [V.sub(to[0], a), V.sub(to[1], b)];
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(point(line), point(own));
    const stretch: number = V.norm(own) / V.norm(line);
    return (place: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(rotation, point(V.sub(place, a)));
      return V.add(b, V.scale([x, y, z], stretch));
    };
  };
  const between = (from: string, to: string): ReturnType<typeof beside> => beside(from, [read(known, to), read(placed, to)]);
  const goals: Map<string, AutoMovieVector3Tuple> = new Map(bones.map(({ bone, toward }) => [bone, turn(toward)]));
  const ends: Map<string, AutoMovieVector3Tuple> = new Map();

  const { tragion, exocanthion, menton, vertex } = landmarks;
  const cheek: AutoMovieVector3Tuple = [0, exocanthion[1] - tragion[1], exocanthion[2] - tragion[2]];
  placed.set("jaw", V.combine([[1, [0, tragion[1], tragion[2]]], [HINGE / V.norm(cheek), cheek]]));
  ends.set("jaw", menton);
  const head: AutoMovieVector3Tuple = read(placed, "head");
  ends.set("head", [head[0], vertex[1], head[2]]);
  const eye: AutoMovieVector3Tuple = read(placed, "leftEye");
  ends.set("leftEye", V.add(eye, V.sub(read(goals, "leftEye"), read(known, "leftEye"))));

  const [forward, height, lateral] = humanSternoclavicularOf(
    { suprasternaleHeight: read(known, "leftShoulder")[1] }, back(read(placed, "leftUpperArm")));
  placed.set("leftShoulder", [lateral, height, forward]);
  placed.set("leftScapula", read(placed, "leftUpperArm"));
  const foot: ReturnType<typeof beside> = between("leftFoot", "leftToe2Proximal");
  placed.set("leftSubtalar", read(placed, "leftFoot"));
  placed.set("leftMidfoot", foot(read(known, "leftMidfoot")));
  for (const name of ["leftFoot", "leftMidfoot"]) ends.set(name, foot(read(goals, name)));

  // A drawn digit ends at the free end of its path. A drawn toe leaves its last joint out.
  for (const { path } of Object.values(parts)) {
    const { joint, offset } = path.at(-1)!;
    if (!offset || !/^left(Thumb|Index|Middle|Ring|Little|Hallux|Toe)/.test(joint)) continue;
    const end: AutoMovieVector3Tuple = V.add(read(placed, joint), offset);
    const last: string = joint.replace(/Intermediate$/, "Distal");
    ends.set(last, end);
    if (last !== joint) placed.set(last, beside(joint, [read(goals, last), end])(read(known, last)));
  }

  const reflect = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [-x, y, z];
  const own = (from: ReadonlyMap<string, AutoMovieVector3Tuple>, name: string): AutoMovieVector3Tuple =>
    name.startsWith("right") ? reflect(read(from, name.replace(/^right/, "left"))) : read(from, name);
  // Every other bone points to the joint that it points to on the known skeleton.
  const at: Map<string, string> = new Map(bones.map(({ bone }) => [read(known, bone).join(), bone]));
  return bones.map(({ bone, parent, tip }): IAutoMovieHumanCalibrationBone => {
    const next: string | undefined = at.get(read(goals, bone).join());
    const toward: AutoMovieVector3Tuple = next === undefined ? own(ends, bone) : own(placed, next);
    return { bone, parent, position: back(own(placed, bone)), toward: back(toward), tip: tip && back(toward) };
  });
}

/** From the tragion to the hinge axis of the jaw, millimetres towards the outer corner of the eye (Beyron 1942). */
const HINGE: number = 13;

/** Forward, up and left to left, up and forward. The way back is the same. */
function turn([x, y, z]: readonly [number, number, number]): AutoMovieVector3Tuple {
  return [z, y, x];
}

const back: (place: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = turn;

function point([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x, y, z };
}
