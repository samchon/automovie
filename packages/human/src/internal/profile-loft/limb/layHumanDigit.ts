import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { readHumanJoint } from "../readHumanJoint";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import { frameHumanLimb } from "./frameHumanLimb";

/** Joints of the digit with the end of its skin, and the way out of its back. */
export function layHumanDigit(
  { joints: names, roll, tip }: IHumanDigitForm, joints: Readonly<Record<string, AutoMovieVector3Tuple>>, back: AutoMovieVector3Tuple,
): [AutoMovieVector3Tuple[], AutoMovieVector3Tuple] {
  const bones: AutoMovieVector3Tuple[] = names.map((name) =>
    readHumanJoint(joints, name),
  );
  const { along: first, front: level } = frameHumanLimb(bones, back)(0);
  const angle: number = roll * Math.PI / 180;
  const front: AutoMovieVector3Tuple = V.combine([
    [AutoMovieGeometryMath.cos(angle), level],
    [AutoMovieGeometryMath.sin(angle), V.cross(first, level)],
  ]);
  const { along, side, front: up } = frameHumanLimb(bones, front)(
    bones.length - 1,
  );
  const bone: number = V.norm(V.sub(bones.at(-1)!, bones.at(-2)!));
  const end: AutoMovieVector3Tuple = V.combine([
    [1, bones.at(-1)!],
    [bone * tip.along, along],
    [bone * tip.side, side],
    [bone * tip.front, up],
  ]);
  return [[...bones, end], front];
}
