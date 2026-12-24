import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerModel,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { humanBranches } from "./humanBranches";
import { humanJointAxes } from "./humanJointAxes";
import { humanRigObservations } from "./humanRigObservations";

/**
 * Retain each requested pivot and every posed axis with its ancestor chain.
 * The next station supplies the last tangent without admitting another bone.
 */
export function humanPosePaths(
  observations: readonly IAutoMovieHumanInput.IObservation[],
  demand: IAutoMovieCompilerModel.IKinematics,
): { observations: IAutoMovieHumanInput.IObservation[]; joints: AutoMovieHumanJointName[] } {
  const selected: Set<AutoMovieHumanJointName> = new Set(demand.joints);
  const paths: Set<string> = new Set();
  function visit(value: object, prefix: string): void {
    for (const [name, item] of Object.entries(value)) {
      if (item === undefined) continue;
      if (item !== null && typeof item === "object")
        visit(item, prefix + name + ".");
      else paths.add(prefix + name);
    }
  }
  visit(demand.pose, "");
  if (paths.size)
    for (const [joint, axes] of humanJointAxes())
      if (axes.some((axis) => paths.has(axis.path))) selected.add(joint);
  const parents: Map<AutoMovieHumanJointName, AutoMovieHumanJointName | null> = new Map();
  const ends: Map<AutoMovieHumanJointName, AutoMovieHumanJointName> = new Map();
  humanBranches((_region, _side, parent, groups, end): void => {
    let previous: AutoMovieHumanJointName | null = parent;
    for (const [i, group] of groups.entries()) {
      const next = groups[i + 1]?.[0] ?? end;
      for (const joint of group) {
        parents.set(joint, previous);
        if (next) ends.set(joint, next);
        previous = joint;
      }
    }
  });
  for (const joint of selected) {
    const parent = parents.get(joint);
    if (parent) selected.add(parent);
  }
  const joints: AutoMovieHumanJointName[] = [];
  const required: Set<AutoMovieHumanJointName> = new Set(selected);
  for (const joint of parents.keys()) {
    if (!selected.has(joint)) continue;
    joints.push(joint);
    const end = ends.get(joint);
    if (end) required.add(end);
  }
  return {
    joints,
    observations: humanRigObservations(
      observations.filter((item) => required.has(item.joint)),
      "T",
    ),
  };
}
