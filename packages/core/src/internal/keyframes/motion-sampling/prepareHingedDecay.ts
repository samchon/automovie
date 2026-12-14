import type { Angles } from "./Angles";
import { prepareInertialValue } from "./prepareInertialValue";

/**
 * Prepare the decay of a hinge's angle offsets, per angle.
 */
export function prepareHingedDecay(
  x: Angles,
  v: Angles,
  duration: number,
  through: boolean,
): (t: number) => Angles {
  const flexion: (t: number) => number = prepareInertialValue(
    x[0],
    v[0],
    duration,
    through,
  );
  const abduction: (t: number) => number = prepareInertialValue(
    x[1],
    v[1],
    duration,
    through,
  );
  const twist: (t: number) => number = prepareInertialValue(
    x[2],
    v[2],
    duration,
    through,
  );
  return (t: number): Angles => [flexion(t), abduction(t), twist(t)];
}
