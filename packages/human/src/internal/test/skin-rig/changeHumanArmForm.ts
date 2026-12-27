import { HUMAN_ARM_FORM } from "../../profile-loft/limb/HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";

/**
 * The form of the arm with other numbers, for a tool that reads what they do.
 *
 * @param variant `name.field=value` divided by commas. A number names a station and a word a swelling, each with its field.
 */
export function changeHumanArmForm(variant: string): IHumanLimbForm {
  return variant.split(",").filter(Boolean).reduce((form: IHumanLimbForm, one: string): IHumanLimbForm => {
    const [key, value] = one.split("=") as [string, string];
    const [name, field] = key.split(".") as [string, string];
    return /^\d+$/u.test(name)
      ? { ...form, stations: form.stations.map((station, i) => (i === Number(name) ? { ...station, [field]: field === "sex" ? { female: 1, male: Number(value) }
        : field === "girth" ? Object.fromEntries(Object.keys(station.girth).map((tape) => [tape, Number(value)])) : Number(value) } : station)) }
      : { ...form, swellings: { ...form.swellings, [name]: { ...form.swellings[name]!, [field]: Number(value) } } };
  }, HUMAN_ARM_FORM);
}
