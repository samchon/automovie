import type {
  IAutoMovieCompilerModel,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";
import { humanSiteBone } from "./humanSiteBone";

/**
 * The observations that the surface at a site needs: those of the bone that carries it and of
 * the joints that bound the surface of that bone.
 *
 * @param site A name that {@link humanSiteBone} knows.
 */
export function materialSiteInput(
  site: Site,
  observations: readonly Observation[],
): IMaterialInput {
  const bone: string = humanSiteBone(site)!;
  const side: string = /^(left|right)/.exec(bone)?.[0] ?? "";
  const names: string[] = [bone, ...BOUNDS[bone.slice(side.length)] ?? []].map(
    // A name with a capital stands for the joint of the same side.
    (name: string): string => /^[A-Z]/.test(name) ? side + name : name,
  );
  // A place at a share of the stature also needs crown and floor.
  if (HUMANOID_SURFACE_REGION_TABLE[site]?.station.type === "level")
    names.push("head", "leftFoot", "rightFoot");
  if (site.startsWith("palmBearing")) names.push(side + "ThumbMetacarpal");
  return {
    bone,
    names,
    observations: observations.filter(
      (item: Observation): boolean => item.posture === "T" && names.includes(item.joint),
    ),
    ...(site === "seat" ? { seat: true } : {}),
  };
}

/** The joints beside its own by which the surface of each bone is bounded. A last phalanx needs none. */
const BOUNDS: Readonly<Partial<Record<string, readonly string[]>>> = {
  head: ["neck", "jaw"],
  neck: ["head"],
  chest: ["neck", "head", "leftUpperArm", "rightUpperArm"],
  spine: ["chest", "leftUpperArm", "rightUpperArm"],
  hips: ["spine", "leftUpperLeg", "rightUpperLeg"],
  UpperArm: ["LowerArm"],
  LowerArm: ["Hand", "UpperArm"],
  Hand: ["IndexProximal", "MiddleProximal", "RingProximal", "LittleProximal"],
  UpperLeg: ["LowerLeg"],
  LowerLeg: ["Foot", "UpperLeg"],
};

type Site = IAutoMovieCompilerModel.ISite["site"];

type Observation = IAutoMovieHumanInput.IObservation;

interface IMaterialInput {
  readonly bone: string;
  readonly names: readonly string[];
  readonly observations: readonly Observation[];
  readonly seat?: true;
}
