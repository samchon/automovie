import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";
import { cross } from "./cross";
import { dot } from "./dot";

export function intersect(a: IPlane, b: IPlane, c: IPlane): IPoint | undefined {
  const bc: IPoint = cross(b.normal, c.normal);
  const determinant: Scalar = dot(a.normal, bc);
  if (determinant.numerator === 0n) return undefined;
  const ca: IPoint = cross(c.normal, a.normal);
  const ab: IPoint = cross(a.normal, b.normal);
  function coordinate(key: keyof IPoint): Scalar {
    return divideMotionKeyFractions(
      addMotionKeyFractions(
        addMotionKeyFractions(
          multiplyMotionKeyFractions(a.offset, bc[key]),
          multiplyMotionKeyFractions(b.offset, ca[key]),
        ),
        multiplyMotionKeyFractions(c.offset, ab[key]),
      ),
      determinant,
    );
  }
  return { x: coordinate("x"), y: coordinate("y"), z: coordinate("z") };
}
