import type {
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solve3 } from "../vectors/tuple3/solve3";
import { add, cross, dot, scale, subtract } from "../vectors/vector3";

/** Pieces have the same centre speed, so only their own central tensors carry spin. */
export function modelImpact(
  pieces: readonly IAutoMovieCompiledModel.IMassProperties[], hit: IAutoMovieCompiledModel.IHit,
): Pick<IAutoMovieCompiledModel.ISplit, "velocity" | "angularVelocity"> {
  let mass: number = 0;
  let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const spin: IAutoMovieCompiledModel.IInertia = {
    xx: 0,
    yy: 0,
    zz: 0,
    xy: 0,
    yz: 0,
    xz: 0,
  };
  for (const piece of pieces) {
    mass += piece.mass;
    first = add(first, scale(piece.centerOfMass, piece.mass));
    for (const key of ["xx", "yy", "zz", "xy", "yz", "xz"] as const)
      spin[key] +=
      piece.inertia[key];
  }
  // Own mass accumulation can overflow binary64.
  if (mass <= 0 || mass === Infinity)
    throw new RangeError("No finite mass for impact");
  const velocity: IAutoMovieVector3 = scale(hit.momentum, 1 / mass);
  let angularVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let energy: number = dot(hit.momentum, velocity) / 2;
  if (hit.at) {
    const arm = subtract(hit.at, scale(first, 1 / mass));
    // Own lever arm difference can overflow binary64.
    if (
      Math.abs(arm.x) === Infinity ||
      Math.abs(arm.y) === Infinity ||
      Math.abs(arm.z) === Infinity
    )
      throw new RangeError("Nonfinite lever arm");
    const moment = cross(arm, hit.momentum);
    const { xx, yy, zz, xy, yz, xz } = spin;
    const turn = solve3(
      [xx, xy, xz],
      [xy, yy, yz],
      [xz, yz, zz],
      [moment.x, moment.y, moment.z],
    );
    // Own 3x3 inertia solve can overflow binary64 on near-singular tensors.
    if (
      !turn ||
      Math.abs(turn[0]) === Infinity ||
      Math.abs(turn[1]) === Infinity ||
      Math.abs(turn[2]) === Infinity
    )
      throw new RangeError("Impact has indeterminate spin");
    angularVelocity = { x: turn[0], y: turn[1], z: turn[2] };
    energy += dot(moment, angularVelocity) / 2;
  }
  const energyTol: number =
    (16 + 4 * pieces.length) * Number.EPSILON * Math.max(hit.energy, energy);
  if (energy < 0 || energy > hit.energy + energyTol)
    throw new RangeError("Momentum exceeds available impact energy");
  return { velocity, angularVelocity };
}
