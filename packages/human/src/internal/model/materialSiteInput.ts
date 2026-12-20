import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieCompilerModel, IAutoMovieHumanInput } from "@automovie/interface";

type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];
type Observation = IAutoMovieHumanInput.IObservation;

interface IMaterialInput {
  readonly bone: AutoMovieHumanoidBone;
  readonly names: readonly string[];
  readonly observations: readonly Observation[];
}

export function chestSite(site: Site): boolean {
  const station = K.HUMANOID_SURFACE_REGION_TABLE[site]?.station;
  return station?.type === "station" && station.bone === "chest" && station.toward === "neck";
}

export function materialSiteInput(site: Site, observations: readonly Observation[]): IMaterialInput {
  function select(bone: AutoMovieHumanoidBone, ...others: string[]): IMaterialInput {
    const names: string[] = [bone, ...others];
    return {
      bone, names,
      observations: observations.filter((item: Observation): boolean => item.posture === "T" && names.includes(item.joint)),
    };
  }
  if (chestSite(site)) return select("chest", "neck", "head", "leftUpperArm", "rightUpperArm");
  if (site === "seat") return select("hips", "spine", "leftUpperLeg", "rightUpperLeg");
  const side: "left" | "right" = site.endsWith("Left") ? "left" : "right";
  if (site.startsWith("thighInner")) return select(`${side}UpperLeg`, `${side}LowerLeg`);
  if (site.startsWith("knee")) return select(`${side}LowerLeg`, `${side}Foot`, `${side}UpperLeg`);
  const digit: string | undefined = /^(thumb|index|middle|ring|little)(Pad|Tip)(Left|Right)$/.exec(site)?.[1];
  if (digit) return select((side + digit[0]!.toUpperCase() + digit.slice(1) + "Distal") as AutoMovieHumanoidBone);
  return select(`${side}Hand`, ...["Index", "Middle", "Ring", "Little"].map(
    (finger: string): string => side + finger + "Proximal",
  ));
}
