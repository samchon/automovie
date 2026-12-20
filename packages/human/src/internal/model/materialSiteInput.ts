import type { AutoMovieHumanoidBone, IAutoMovieCompilerModel, IAutoMovieHumanInput } from "@automovie/interface";

type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];
type Observation = IAutoMovieHumanInput.IObservation;

/** Keep the opposite hand and unrelated finger sections out of the read. */
export function materialSiteInput(site: Site, observations: readonly Observation[]) {
  if (site === "sternum") {
    const names = ["chest", "neck", "head", "leftUpperArm", "rightUpperArm"];
    return {
      bone: "chest" as const, names,
      observations: observations.filter((item) => item.posture === "T" && names.includes(item.joint)),
    };
  }
  const side = site.endsWith("Left") ? "left" : "right";
  const digit = /^(thumb|index|middle|ring|little)(Pad|Tip)(Left|Right)$/.exec(site)?.[1];
  const name = digit ? digit[0]!.toUpperCase() + digit.slice(1) + "Distal" : "Hand";
  const bone = (side + name) as AutoMovieHumanoidBone;
  const names = digit ? [bone] : [bone, ...["Index", "Middle", "Ring", "Little"].map(
    (finger) => side + finger + "Proximal",
  )];
  return {
    bone, names,
    observations: observations.filter((item) => item.posture === "T" && names.includes(item.joint)),
  };
}
