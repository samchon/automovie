import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * How dense a part of a vehicle is beside the shell of its body, whose density is 1.
 *
 * A body is drawn of sheets some centimetres thick that are hollow in truth: two steel skins of
 * 0.8 mm in 40 mm. A pane, a casting and a wheel are filled by a share of their own.
 *
 * @param matter Kilograms per cubic metre of what the part is made of.
 * @param filled Share of the drawn part that this matter fills. All of it when absent.
 */
export function shellDensity(matter: number, filled: number = 1): number {
  return (matter * filled) / SHELL;
}

const SHELL: number = (MATERIAL_DENSITIES.steel * 2 * 0.0008) / 0.04;
