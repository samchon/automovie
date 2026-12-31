import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { frameHumanLimb } from "./frameHumanLimb";

/**
 * Turn the sections of a limb about their front axis onto a line across it. The
 * knuckles and the balls of the toes lie on such a line, and the skin ends along
 * it.
 *
 * @param line Way across the limb in the direction of the side axis.
 * @param bone Endpoints when the frame follows a single unmodified bone.
 */
export function turnHumanLimbSections(
  frame: (place: number) => IHumanRigFrame, { from, to }: IHumanLimbForm.ILean, line: AutoMovieVector3Tuple,
  bone?: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
): ReturnType<typeof frameHumanLimb> {
  const end: IHumanRigFrame = frame(to);
  const whole: number = AutoMovieGeometryMath.atan2(
    AutoMovieGeometrySolidVector.dot(line, end.along),
    AutoMovieGeometrySolidVector.dot(line, end.side),
  );
  const endCos = AutoMovieGeometryMath.cos(whole);
  const endSin = AutoMovieGeometryMath.sin(whole);
  // A single bone has a fixed basis. Trial planes need only its
  // interpolated origin and the turned normal. Finish the side axis
  // when a plane is drawn or receives a contact.
  function read(place: number, point?: undefined, contact?: undefined, output?: IHumanRigFrame): IHumanRigFrame;
  function read(place: number, point: AutoMovieVector3Tuple, contact?: frameHumanLimb.IContact): number;
  function read(
    place: number,
    point?: AutoMovieVector3Tuple,
    contact?: frameHumanLimb.IContact,
    output?: IHumanRigFrame,
  ): IHumanRigFrame | number {
    const basis = bone ? end : frame(place);
    const { side, front, along } = basis;
    const other = 1 - place;
    const ox = bone ? other * bone[0][0] + place * bone[1][0] : basis.origin[0];
    const oy = bone ? other * bone[0][1] + place * bone[1][1] : basis.origin[1];
    const oz = bone ? other * bone[0][2] + place * bone[1][2] : basis.origin[2];
    const angle: number = whole *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (place - from) / (to - from));
    const c = angle === whole ? endCos : angle === 0 ? 1 : AutoMovieGeometryMath.cos(angle);
    const s = angle === whole ? endSin : angle === 0 ? 0 : AutoMovieGeometryMath.sin(angle);
    const ax = c * along[0] - s * side[0];
    const ay = c * along[1] - s * side[1];
    const az = c * along[2] - s * side[2];
    const distance = point && (ax * (point[0] - ox) + ay * (point[1] - oy) + az * (point[2] - oz));
    if (distance !== undefined && (!contact || Math.abs(distance) >= contact.tolerance))
      return distance;
    const target = output ?? contact?.destination?.();
    if (target) {
      frameHumanLimb.write(target.origin, ox, oy, oz);
      frameHumanLimb.write(target.front, front[0], front[1], front[2]);
      frameHumanLimb.write(target.along, ax, ay, az);
      frameHumanLimb.write(target.side, c * side[0] + s * along[0], c * side[1] + s * along[1], c * side[2] + s * along[2]);
    }
    const section: IHumanRigFrame = target ?? {
      origin: bone ? [ox, oy, oz] : basis.origin,
      front,
      side: [
        c * side[0] + s * along[0],
        c * side[1] + s * along[1],
        c * side[2] + s * along[2],
      ],
      along: [ax, ay, az],
    };
    if (distance === undefined) return section;
    contact!.keep(place, section);
    return distance;
  }
  return Object.assign((place: number): IHumanRigFrame => read(place), {
    into: (place: number, output: IHumanRigFrame): IHumanRigFrame => read(place, undefined, undefined, output),
    ahead: (point: AutoMovieVector3Tuple, place: number, contact?: frameHumanLimb.IContact): number =>
      read(place, point, contact),
  });
}
