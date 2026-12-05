import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";

import { admitArchetypeMassRecord } from "./admitArchetypeMassRecord";

import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";

/**
 * The moment of inertia about a line, such as the axis a bat is swung about
 * through the hands.
 */
export function aboutMassArchetype(
  properties: AutoMovieArchetypeMass.IProperties,
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): number {
  admitArchetypeMassRecord(properties);
  const scale: number = Math.max(
    Math.abs(direction.x),
    Math.abs(direction.y),
    Math.abs(direction.z),
  );
  if (scale <= 0)
    throw new Error("A moment needs a point and nonzero line direction");
  const scaled: IAutoMovieVector3 = {
    x: direction.x / scale,
    y: direction.y / scale,
    z: direction.z / scale,
  };
  const length: number = Math.hypot(scaled.x, scaled.y, scaled.z);
  const n: IAutoMovieVector3 = {
    x: scaled.x / length,
    y: scaled.y / length,
    z: scaled.z / length,
  };
  const i: AutoMovieArchetypeMass.IInertia = properties.inertia;
  const central: number = sumArchetypeMassArithmetic([
    productArchetypeMassArithmetic(i.xx, n.x, n.x),
    productArchetypeMassArithmetic(i.yy, n.y, n.y),
    productArchetypeMassArithmetic(i.zz, n.z, n.z),
    productArchetypeMassArithmetic(2, i.xy, n.x, n.y),
    productArchetypeMassArithmetic(2, i.xz, n.x, n.z),
    productArchetypeMassArithmetic(2, i.yz, n.y, n.z),
  ]);
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    properties.centerOfMass,
    through,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(offset, n);
  const result: number = sumArchetypeMassArithmetic([
    central,
    productArchetypeMassArithmetic(properties.mass, across.x, across.x),
    productArchetypeMassArithmetic(properties.mass, across.y, across.y),
    productArchetypeMassArithmetic(properties.mass, across.z, across.z),
  ]);
  if (result < 0)
    throw new Error("A line moment must have nonnegative inertia");
  return result;
}
