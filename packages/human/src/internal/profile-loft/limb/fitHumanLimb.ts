import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { tapeHumanSkin } from "./tapeHumanSkin";

/**
 * Skin of a person's limb with the tapes that were asked for.
 *
 * A tape rises with the radius of its own station almost alone, by a full turn
 * for each millimetre. Newton's method with that slope corrects all stations at
 * once until every tape agrees. A free end closes round only after that, so a tape
 * there is the one before the skin closes. Where swellings leave no such skin, the
 * nearest one stands.
 *
 * @param miss Told of each tape that the skin does not reach.
 */
export function fitHumanLimb(
  form: IHumanLimbForm, { girths, swellings }: IHumanLimbMeasures, miss?: HumanGirthMiss,
): IHumanLimbSkin {
  const open: IHumanLimbForm = {
    ...form,
    reach: { ...form.reach, round: undefined },
  };
  let radii: number[] = girths.map((girth) => girth / (2 * Math.PI));
  let best: { readonly radii: readonly number[]; readonly errors: readonly number[]; readonly worst: number } | undefined;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const skin: IHumanLimbSkin = shapeHumanLimb(open, radii, swellings);
    const errors: number[] = form.stations.map(
      ({ place }, i) => girths[i]! - tapeHumanSkin((direction) => skin.radius(place, direction)),
    );
    const worst: number = Math.max(...errors.map(Math.abs));
    if (!best || worst < best.worst) best = { radii, errors, worst };
    if (worst <= TOLERANCE) break;
    radii = radii.map((radius, i) => radius + errors[i]! / (2 * Math.PI));
  }
  for (const [i, error] of best!.errors.entries())
    if (!(Math.abs(error) <=
      TOLERANCE))
      miss?.(form.stations[i]!.place, girths[i]!, girths[i]! - error);
  return shapeHumanLimb(form, best!.radii, swellings);
}
/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;

const ROUNDS: number = 60;
