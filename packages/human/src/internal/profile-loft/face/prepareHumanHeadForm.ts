import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";

/** Each relief has one owner. The neck and the shared section addresses stay fixed. */
const PROFILES: Readonly<Record<"skull" | "face" | "brow" | "nose", readonly string[]>> = {
  skull: ["mastoid"],
  face: [
    "temple",
    "philtralColumn",
    "philtralTop",
    "philtralDimple",
    "chin",
    "retromandibularHollow",
    "submentalHollow",
  ],
  brow: ["browRidge", "browTail", "eyeSocket", "innerSocket", "lidFold"],
  nose: ["nasion", "noseBridge"],
} as const;

/** Compose feature curves before fitting the common tube and laying the landmarks. */
export function prepareHumanHeadForm(
  features: ReturnType<typeof prepareHumanFeatures>,
  original: IHumanLimbForm = HUMAN_HEAD_FORM,
): IHumanLimbForm {
  if (!features) return original;
  let changes: Record<string, IHumanLimbForm.ISwelling> | undefined;
  for (const region of ["skull", "face", "brow", "nose"] as const) {
    if (!features.has(region)) continue;
    const names: readonly string[] = PROFILES[region].filter(
      (name: string): boolean => Object.hasOwn(original.swellings, name),
    );
    let measured: Readonly<Record<string, IHumanLimbForm.ISwelling>> | undefined;
    const profile = features.draw(region, undefined, undefined, () => {
      measured = Object.freeze(Object.fromEntries(names.map((name) => {
        const mark = original.swellings[name]!;
        return [name, Object.freeze({
          ...mark,
          ...(mark.sex && { sex: Object.freeze({ ...mark.sex }) }),
        })];
      })));
      return measured;
    }, (result) => (measured !== undefined && result === measured) || (
      Object.keys(result).length === names.length && names.every((name) => {
        const mark = result[name];
        if (!mark || mark.paired !== original.swellings[name]!.paired) return false;
        const { width, above, below, place, direction, height, sex } = mark;
        return width > 0 && above > 0 && below > 0 &&
          Number.isFinite(width) && Number.isFinite(above) && Number.isFinite(below) &&
          Number.isFinite(place) && Number.isFinite(direction) && Number.isFinite(height) &&
          (sex === undefined || (Number.isFinite(sex.female) && Number.isFinite(sex.male)));
      })
    ));
    // Rejected drawings return the frozen measured profile as well.
    if (profile === measured) continue;
    changes ??= { ...original.swellings };
    for (const name of names) changes[name] = profile[name]!;
  }
  return changes ? { ...original, swellings: changes } : original;
}
