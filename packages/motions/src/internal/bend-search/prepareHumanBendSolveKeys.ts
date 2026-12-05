import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendMoment as IMoment } from "./IHumanBendMoment";
import {
  prepareHumanBendStrainSolver,
} from "./prepareHumanBendStrainSolver";
import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";
import type { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";

/**
 * Fit exact wrist keys with a shared prepared posture.
 *
 * Validate finite, strictly increasing action seconds before reading goals.
 * Sample a fresh copy of the hint at each exact key.
 */
export function prepareHumanBendSolveKeys(
  props: IFixed,
  keys: readonly AutoMovieMotionHumanBend.ISolveKey[],
  preparePreset: IHumanBendArmPreset,
): (t: number) => IAutoMovieVector3 | undefined {
  if (keys.length === 0) return (): undefined => undefined;
  const times: readonly number[] = keys.map(
    ({ time }: AutoMovieMotionHumanBend.ISolveKey): number => time,
  );
  for (const [index, time] of times.entries())
    if (!Number.isFinite(time) || (index > 0 && time <= times[index - 1]!))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${index}].time`,
        value: time,
        reason: "Bend key times must be finite and strictly increase",
        fix: "give each Bend key a distinct, finite, increasing action second",
      });
  const moments: readonly IMoment[] = keys.map(
    ({ posture, trunk, point, rotation }: AutoMovieMotionHumanBend.ISolveKey): IMoment => ({
      posture,
      trunk,
      point,
      rotation,
    }),
  );
  const prepare: ReturnType<typeof prepareHumanBendStrainSolver> = prepareHumanBendStrainSolver(props, preparePreset);
  const hints: Map<number, IAutoMovieVector3> = new Map();
  for (let first: number = 0; first < moments.length;) {
    const placed: IMoment = moments[first]!;
    let end: number = first + 1;
    while (
      end < moments.length &&
      moments[end]!.posture === placed.posture &&
      moments[end]!.trunk === placed.trunk
    )
      ++end;
    const solve: ReturnType<typeof prepare> = prepare(
      placed,
      end - first > 1,
    );
    for (let i: number = first; i < end; ++i)
      hints.set(times[i]!, solve(moments[i]!));
    first = end;
  }
  return (t: number): IAutoMovieVector3 | undefined => {
    const hint: IAutoMovieVector3 | undefined = hints.get(t);
    return hint === undefined ? undefined : { ...hint };
  };
}
