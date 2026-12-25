import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieRigMass,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsContentsWeighing } from "@automovie/physics";

import type { IMovedBody } from "./IMovedBody";
import type { IMovingFrame } from "./IMovingFrame";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { carriesLink } from "./carriesLink";
import { shiftMoving } from "./shiftMoving";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Find what has to act on each link of a body for it to move as it does.
 *
 * A link of the mass `m` whose centre has the acceleration `a` needs the force `m (a - g)`
 * and about its centre the moment `I w' + w x I w`. This is the outward half of the
 * recursion of Newton and Euler, written in the axes of the world. The mass and its centre
 * are those of what still hangs on the root.
 *
 * @returns What is missing, where a link states no mass or a part moves by its own
 * mechanics.
 */
export function weighBody(
  number: number,
  { id, rig }: IAutoMovieResolvedBody,
  moved: IMovedBody,
  gravity: IAutoMovieVector3,
): IWeighedBody | string {
  const { add, addScaled, cross, scale, subtract } = AutoMovieGeometryVector3;
  const [loose] = rig.rig.loose ?? [];
  if (loose) return `movement of the mass of ${loose.id} of ${id}`;
  const rested: IAutoMovieRigMass[] = [];
  for (const { id: link } of rig.links) {
    const stated: IAutoMovieRigMass | null = rig.rig.links.find((one) => one.id === link)?.mass ??
      null;
    if (!stated) return `mass of ${link} of ${id}`;
    rested.push(stated);
  }
  const masses: readonly IAutoMovieRigMass[] = AutoMoviePhysicsContentsWeighing.weigh(
    { rig, masses: rested, read: moved.value },
  );
  const centres: readonly IMovingFrame[] = masses.map(({ centre }, link) =>
    shiftMoving(moved.links[link]!, centre),
  );
  const borne: readonly number[] = masses.map((one, link) =>
    carriesLink(rig, moved.parted, 0, link) ? one.mass : 0,
  );
  const mass: number = borne.reduce((sum, one) => sum + one, 0);
  if (!(mass > 0)) return `a mass above 0 of ${id}`;
  const centre: IAutoMovieVector3 = scale(
    borne.reduce(
      (sum, one, link) => addScaled(sum, centres[link]!.position, one),
      NONE,
    ),
    1 / mass,
  );
  const wrenches: readonly IWrench[] = masses.map((one, link) => {
    const { position, acceleration, rotation, turning, turningRate } = centres[link]!;
    const force: IAutoMovieVector3 = scale(
      subtract(acceleration, gravity),
      one.mass,
    );
    const spun = (turn: IAutoMovieVector3): IAutoMovieVector3 =>
      turnInertia(one, rotation, turn);
    const own: IAutoMovieVector3 = add(
      spun(turningRate),
      cross(turning, spun(turning)),
    );
    return { force, moment: add(own, cross(subtract(position, centre), force)) };
  });
  return { body: number, rig, moved, mass, centre, wrenches };
}

/** The tensor of inertia of a link times a turning speed, both in the world. */
function turnInertia(
  { moments: { x: xx, y: yy, z: zz }, products: { x: yz, y: zx, z: xy } }: IAutoMovieRigMass,
  rotation: IMovingFrame["rotation"],
  turn: IAutoMovieVector3,
): IAutoMovieVector3 {
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const { x, y, z } = rotateVector(inverse(rotation), turn);
  return rotateVector(rotation, {
    x: xx * x + xy * y + zx * z,
    y: xy * x + yy * y + yz * z,
    z: zx * x + yz * y + zz * z,
  });
}
