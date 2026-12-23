import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { tapeHumanSkin } from "./tapeHumanSkin";

/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
const ROUNDS: number = 60;

/**
 * Skin of a person's limb with the tapes that were asked for.
 *
 * A tape rises with the radius of its own station almost alone, by a full turn
 * for each millimetre. Newton's method with that slope corrects all stations at
 * once until every tape agrees.
 */
export function fitHumanLimb(
  form: Pick<IHumanLimbForm, "stations" | "swellings">, { girths, swellings }: IHumanLimbMeasures,
): IHumanLimbSkin {
  let radii: number[] = girths.map((girth) => girth / (2 * Math.PI));
  for (let round: number = 0; round < ROUNDS; ++round) {
    const skin: IHumanLimbSkin = shapeHumanLimb(form, radii, swellings);
    const errors: number[] = form.stations.map(({ place }, i) => girths[i]! - tapeHumanSkin((direction) => skin.radius(place, direction)));
    if (errors.every((error) => Math.abs(error) <= TOLERANCE)) return skin;
    radii = radii.map((radius, i) => radius + errors[i]! / (2 * Math.PI));
  }
  throw new RangeError("The swellings of the limb leave no skin for its tapes.");
}
