import type { IWalkStepFootStep } from "./IWalkStepFootStep";
import { walkFootStanceInstants } from "../../internal/walk-foot-contacts/walkFootStanceInstants";

/*
 * The seconds inside a foot's stances where their rockers hand over
 * (`walkFootStance.instants`), and where a landing carried from an outgoing
 * run has eased into its new stance: the knots its stance pitch is solved at
 * besides its toe-offs and heel strikes. A step turn in place stands flat and
 * has none.
 * Parameter own: The foot's footfalls, in order.
 * Parameter typical: The gait's cruising stance, seconds.
 * Parameter raised: How far the gait holds the heels off the floor, degrees.
 * Parameter inPlace: A stepping turn, whose stances stand flat.
 * Parameter landing: A raised gait's closing stance, seconds.
 * Returns: The seconds, in order.
 */
export function walkStepFootRockers(
  own: readonly IWalkStepFootStep[],
  typical: number,
  raised: number,
  inPlace: boolean,
  landing: number = typical,
): number[] {
  if (inPlace) return [];
  const out: number[] = [];
  for (let i: number = 0; i <= own.length; i++) {
    const previous: IWalkStepFootStep | undefined = own[i - 1];
    const next: IWalkStepFootStep | undefined = own[i];
    if (previous?.inPlace === true) continue;
    const strike: number = previous?.heelStrike ?? -Infinity;
    const toeOff: number = next?.toeOff ?? Infinity;
    out.push(
      ...walkFootStanceInstants(
        strike,
        toeOff,
        typical,
        raised,
        (previous ?? next)?.backward === true,
        landing,
      ),
    );
    if (previous?.inherited !== undefined)
      out.push(strike + Math.min(typical, toeOff - strike) / 3);
  }
  return out.sort((a: number, b: number): number => a - b);
}
