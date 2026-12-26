import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";

/** Each relief has one owner. The neck and the shared section addresses stay fixed. */
const PROFILES: Readonly<Record<"skull" | "face" | "brow" | "nose", readonly string[]>> = {
  skull: ["frontalEminence", "parietalEminence", "occiput", "mastoid", "sagittal", "frontalSlope"],
  face: ["cheekbone", "zygomaticArch", "buccalHollow", "tearTrough", "temple", "nasolabialFold",
    "philtralColumn", "philtralDimple", "mentolabialSulcus", "chin", "chinSide", "jawline", "gonialAngle",
    "retromandibularHollow", "submentalHollow", "mandibularNotch"],
  brow: ["browRidge", "browTail", "eyeSocket", "innerSocket", "lidFold"],
  nose: ["nasion", "noseBridge", "noseTip", "noseSide", "ala", "alarCrease", "columella",
    "softTriangle", "supraalarCrease", "tipDome"],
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
    const names: readonly string[] = PROFILES[region].filter((name: string): boolean => Object.hasOwn(original.swellings, name));
    const profile: Readonly<Record<string, IHumanLimbForm.ISwelling>> = features.draw(region, undefined, undefined, (): Readonly<Record<string, IHumanLimbForm.ISwelling>> => Object.freeze(Object.fromEntries(
      names.map((name: string): [string, IHumanLimbForm.ISwelling] => [name, Object.freeze({ ...original.swellings[name]! })]),
    )), (result: Readonly<Record<string, IHumanLimbForm.ISwelling>>): boolean => Object.keys(result).length === names.length && names.every((name: string): boolean => {
      const mark: IHumanLimbForm.ISwelling | undefined = result[name];
      return mark !== undefined && mark.width > 0 && mark.above > 0 && mark.below > 0 &&
        mark.paired === original.swellings[name]!.paired;
    }));
    changes ??= { ...original.swellings };
    for (const name of names) changes[name] = profile[name]!;
  }
  return changes ? { ...original, swellings: changes } : original;
}
