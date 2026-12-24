import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerModel,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { chestSite } from "./chestSite";
import { headSite } from "./headSite";
import { thighSite } from "./thighSite";

export function materialSiteInput(
  site: Site,
  observations: readonly Observation[],
): IMaterialInput {
  function select(
    bone: AutoMovieHumanoidBone,
    ...others: string[]
  ): IMaterialInput {
    const names: string[] = [bone, ...others];
    return {
      bone,
      names,
      observations: observations.filter(
        (item: Observation): boolean => item.posture === "T" && names.includes(item.joint),
      ),
    };
  }
  if (headSite(site)) return select("head", "neck", "jaw");
  if (site === "nape" || site === "throat" || site.startsWith("neck"))
    return select("neck", "head");
  if (chestSite(site) || site === "back")
    return select("chest", "neck", "head", "leftUpperArm", "rightUpperArm");
  if (site === "abdomen" || site === "lowerBack")
    return select("spine", "chest", "leftUpperArm", "rightUpperArm");
  if (site === "liver" || site === "spleen" || /^(ribs|kidney)/.test(site))
    return select("spine", "chest", "leftUpperArm", "rightUpperArm", "head", "leftFoot", "rightFoot");
  if (site === "seat" || site === "groin") {
    const pelvis = select("hips", "spine", "leftUpperLeg", "rightUpperLeg");
    return site === "seat" ? { ...pelvis, seat: true } : pelvis;
  }
  const side: "left" | "right" = site.endsWith("Left") ? "left" : "right";
  if (thighSite(site)) return select(`${side}UpperLeg`, `${side}LowerLeg`);
  if (/^(knee|calf|shin)/.test(site))
    return select(`${side}LowerLeg`, `${side}Foot`, `${side}UpperLeg`);
  if (site.startsWith("upperArm"))
    return select(`${side}UpperArm`, `${side}LowerArm`);
  if (/^(elbow|forearm|wrist)/.test(site))
    return select(`${side}LowerArm`, `${side}Hand`, `${side}UpperArm`);
  const digit: string | undefined = /^(thumb|index|middle|ring|little)(Pad|Tip)(Left|Right)$/.exec(
    site,
  )?.[1];
  if (digit)
    return select((side + digit[0]!.toUpperCase() + digit.slice(1) + "Distal") as AutoMovieHumanoidBone);
  return select(`${side}Hand`, ...["Index", "Middle", "Ring", "Little"].map(
    (finger: string): string => side + finger + "Proximal",
  ), ...(site.startsWith("palmBearing") ? [side + "ThumbMetacarpal"] : []));
}
type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];

type Observation = IAutoMovieHumanInput.IObservation;

interface IMaterialInput {
  readonly bone: AutoMovieHumanoidBone;
  readonly names: readonly string[];
  readonly observations: readonly Observation[];
  readonly seat?: true;
}
