import { StrikingLimb } from "./StrikingLimb";
import type { StrikingVerdicts } from "./StrikingVerdicts";

/*
 * The limb's gap to the other body, prepared for a strike.
 * Parameter strike: The strike.
 * Returns: The reader of the gap at a film second; infinite when there is no
 * other body.
 */
export function prepareStrikingVerdictsGap(
  strike: StrikingVerdicts.IStrike,
): (t: number) => StrikingLimb.IGap {
  const other: StrikingVerdicts.IStrike["other"] = strike.other;
  if (other === undefined)
    return (): StrikingLimb.IGap => ({
      distance: Infinity,
      bone: undefined,
      part: "nothing",
    });
  const gap: ReturnType<typeof StrikingLimb.prepareGap> =
    StrikingLimb.prepareGap(strike.body, strike.limb, other.body);
  const bones: ReturnType<typeof strike.performance.bones> =
    strike.performance.bones(strike.id);
  const others: ReturnType<typeof strike.performance.bones> =
    strike.performance.bones(other.id);
  return (t: number): StrikingLimb.IGap => gap(bones(t), others(t));
}
