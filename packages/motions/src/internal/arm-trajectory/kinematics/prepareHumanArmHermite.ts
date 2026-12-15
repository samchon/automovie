import type { IHumanMinimumJerkSplineDerivatives } from "../../posture-curves/IHumanMinimumJerkSplineDerivatives";
import { prepareHumanLastAtOrBelow } from "../../posture-curves/prepareHumanLastAtOrBelow";
import { prepareHumanMinimumJerkSplineDerivatives } from "../../posture-curves/prepareHumanMinimumJerkSplineDerivatives";
import { prepareHumanMinimumJerkSplineQuintic } from "../../posture-curves/prepareHumanMinimumJerkSplineQuintic";
import type { IHumanArmKnotReading } from "./IHumanArmKnotReading";

/**
 * Factor an immutable arm clock once for all candidate paths.
 *
 * The jerk and snap equations depend on interval lengths alone. Each path
 * supplies a new right-hand side and owns its derivatives. A material sweep
 * can visit just one interval, so bind quintics only where sampled.
 */
export function prepareHumanArmHermite(
  times: readonly number[],
): (x: readonly (readonly number[])[]) => (t: number) => IHumanArmKnotReading {
  const n: number = times.length;
  const start: number = times[0]!;
  const end: number = times[n - 1]!;
  const solve: ReturnType<typeof prepareHumanMinimumJerkSplineDerivatives> =
    prepareHumanMinimumJerkSplineDerivatives(times);
  const knot: (t: number) => number = prepareHumanLastAtOrBelow(times, n - 1);
  const widths: number[] = times.slice(1).map(
    (time: number, i: number): number => time - times[i]!,
  );
  type Segment = ReturnType<typeof prepareHumanMinimumJerkSplineQuintic>;
  return (x: readonly (readonly number[])[]) => {
    const solved: readonly IHumanMinimumJerkSplineDerivatives[] = solve(x);
    const segments: Segment[] = new Array<Segment>(widths.length);
    return (t: number): IHumanArmKnotReading => {
      if (t <= start) return { knot: 0, coordinates: [...x[0]!] };
      if (t >= end) return { knot: n - 1, coordinates: [...x[n - 1]!] };
      const i: number = knot(t);
      const h: number = widths[i]!;
      const read: Segment = segments[i] ??= prepareHumanMinimumJerkSplineQuintic(
        x[i]!, x[i + 1]!,
        solved[i]!.velocity, solved[i + 1]!.velocity,
        solved[i]!.acceleration, solved[i + 1]!.acceleration,
        h,
      );
      return { knot: i, coordinates: read((t - times[i]!) / h) };
    };
  };
}
