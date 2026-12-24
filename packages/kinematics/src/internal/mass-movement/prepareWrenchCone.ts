import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IWrenchBearer } from "./IWrenchBearer";
import type { IWrenchCone } from "./IWrenchCone";
import { listContactPushes } from "./listContactPushes";
import { projectOnCone } from "./projectOnCone";
import { spanVectors } from "./spanVectors";
import { writeWrench } from "./writeWrench";

/** Loads on a circle from which the first planes are taken. */
const PROBES: number = 8;

/** Distance of a wrench below which it lies in the cone, as the sums round. */
const ROUNDING: number = 1e-9;

const NONE: Vector = { x: 0, y: 0, z: 0 };
const UPRIGHT: readonly number[] = [0, 0, 0, 0, 0, 1];

/**
 * Gather what contacts can give together, and what nobody can.
 *
 * The first planes come from loads that surely lie outside: a weight beside all contacts,
 * and one that leans as far as it is high. The others are laid where a movement passes them.
 * No plane speaks of a part that nothing gives. That part is asked at the ends of a piece
 * alone, and a plane would ask it at every control number.
 *
 * @param contacts Where they are now.
 * @param others What gives a force of its own beside them, such as a hold.
 * @param about The point that moments are told about.
 * @param length Unit of length, metres.
 * @param force Unit of force, newtons.
 * @param free Whether any moment about the upright line counts as given.
 */
export function prepareWrenchCone(
  contacts: readonly IAutoMovieResolvedContact[],
  others: readonly IWrenchBearer[],
  about: Vector,
  length: number,
  force: number,
  free: boolean,
): IWrenchCone {
  const press = (arm: Vector, push: Vector): readonly number[] => writeWrench(
    push,
    V.scale(V.cross(arm, push), 1 / length),
  );
  const unit = (vector: readonly number[]): readonly number[] => {
    const size: number = Math.hypot(...vector);
    return vector.map((one) => one / size);
  };

  const ways: (readonly number[])[] = [];
  let rest: readonly number[] = writeWrench(NONE, NONE);
  let reach: number = 0;
  for (const contact of contacts) {
    const pushes: readonly Vector[] = listContactPushes(contact);
    const { normal, pull }: IAutoMovieResolvedContact = contact;
    for (const corner of contact.corners) {
      const arm: Vector = V.subtract(corner, about);
      reach = Math.max(reach, V.length(arm) / length);
      for (const push of pushes) ways.push(unit(press(arm, push)));
      if (normal && pull && pull < Infinity) {
        const held: readonly number[] = press(
          arm,
          V.scale(normal, -pull / force),
        );
        rest = rest.map((one, row) => one + held[row]!);
      }
    }
  }
  if (free) ways.push(UPRIGHT, UPRIGHT.map((one) => -one));

  const own: readonly (readonly number[])[] = spanVectors(ways);
  const equal: readonly (readonly number[])[] = spanVectors(
    others.flatMap(({ arm, pushes, turns }) => [
      ...pushes.map((push) => unit(press(arm, push))),
      ...(turns ? [3, 4, 5].map((row) => UPRIGHT.map((_, index) => Number(index === row))) : []),
    ]),
    own,
  );
  const given: readonly (readonly number[])[] = [...own, ...equal];
  const [upright] = spanVectors([UPRIGHT], given);
  const loose: boolean = upright !== undefined &&
    given.every((one) => Math.abs(one[5]!) <= ROUNDING);
  const planes: (readonly number[])[] = [];
  const cone: IWrenchCone = {
    ways,
    rest,
    equal,
    loose,
    planes,
    ends: spanVectors(
      UPRIGHT.map((_, row) => UPRIGHT.map((__, index) => Number(index === row))),
      loose ? [...given, UPRIGHT] : given,
    ),
  };
  if (contacts.length)
    for (let probe: number = 0; probe < 2 * PROBES; ++probe) {
      const angle: number = (2 * Math.PI * probe) / PROBES;
      const [x, z]: readonly [number, number] = [
        Math3.cos(angle),
        Math3.sin(angle),
      ];
      const whole: readonly number[] = probe < PROBES
        ? press(
            {
              x: (2 * reach + 1) * length * x,
              y: 0,
              z: (2 * reach + 1) * length * z,
            },
            { x: 0, y: 1, z: 0 },
          )
        : writeWrench({ x, y: 1, z }, NONE);
      const load: readonly number[] = cone.ends.reduce((left, direction) => {
        const along: number = direction.reduce(
          (sum, one, row) => sum + one * left[row]!,
          0,
        );
        return left.map((one, row) => one - along * direction[row]!);
      }, whole);
      const plane: readonly number[] | undefined = projectOnCone(
        ways,
        load,
      )?.away;
      if (plane && Math.hypot(...plane) > ROUNDING) planes.push(unit(plane));
    }
  return cone;
}
