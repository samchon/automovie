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

import { attachedLinks } from "../mass-movement/attachedLinks";
import { declaredMasses } from "../mass-movement/declaredMasses";
import type { IMovedBody } from "./IMovedBody";
import type { IMovingFrame } from "./IMovingFrame";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import type { IWrenchSpread } from "./IWrenchSpread";
import { shiftMoving } from "./shiftMoving";
import { spreadWeight } from "./spreadWeight";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Find what has to act on each link of a body for it to move as it does.
 *
 * A link of the mass `m` whose centre has the acceleration `a` needs the force `m (a - g)`
 * and about its centre the moment `I w' + w x I w`. This is the outward half of the
 * recursion of Newton and Euler, written in the axes of the world. The mass and its centre
 * are those of what still hangs on the root.
 *
 * @param fixed Declared masses in parent order when the reader has excluded vessels.
 * @returns What is missing, where a link states no mass or a part moves by its own
 * mechanics.
 */
export function weighBody(
  number: number,
  { id, rig }: IAutoMovieResolvedBody,
  moved: IMovedBody,
  gravity: IAutoMovieVector3,
  fixed?: readonly IAutoMovieRigMass[] | string,
): IWeighedBody | string {
  const { add, addScaled, cross, scale, subtract } = AutoMovieGeometryVector3;
  const [loose] = rig.rig.loose ?? [];
  if (loose) return `movement of the mass of ${loose.id} of ${id}`;
  const rested: readonly IAutoMovieRigMass[] | string = fixed ?? declaredMasses(rig);
  if (typeof rested === "string") return `mass of ${rested} of ${id}`;
  const masses: readonly IAutoMovieRigMass[] = fixed === undefined
    ? AutoMoviePhysicsContentsWeighing.weigh({ rig, masses: rested, read: moved.value })
    : rested;
  const centres: readonly IMovingFrame[] = masses.map(({ centre }, link) =>
    shiftMoving(moved.links[link]!, centre),
  );
  const attached: Uint8Array | null = attachedLinks(rig, moved.parted);
  const mass: number = masses.reduce(
    (sum: number, one: IAutoMovieRigMass, link: number): number =>
      attached && !attached[link] ? sum : sum + one.mass,
    0,
  );
  if (mass <= 0) return `a mass above 0 of ${id}`;
  const centre: IAutoMovieVector3 = scale(
    masses.reduce(
      (
        sum: IAutoMovieVector3,
        one: IAutoMovieRigMass,
        link: number,
      ): IAutoMovieVector3 =>
        attached && !attached[link]
          ? sum
          : addScaled(sum, centres[link]!.position, one.mass),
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
  return {
    body: number, rig, moved, mass, centre, attached, wrenches,
    ...(moved.links[0]!.spread && { spread: spreadOf() }),
  };

  function spreadOf(): IWrenchSpread {
    // What a vessel holds changes its mass with a coordinate, which nothing bounds here.
    return rig.rig.links.some(({ contents }) => contents?.length)
      ? { force: Infinity, moment: Infinity }
      : spreadWeight(masses, centres, attached, gravity, centre);
  }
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
