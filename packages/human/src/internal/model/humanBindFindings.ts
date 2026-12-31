import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Check path membership by identity across independently ordered posture surveys. */
export function humanBindFindings(
  input: Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">,
): ReturnType<typeof humanFinding>[] {
  const errors: ReturnType<typeof humanFinding>[] = [];
  const { bind, skeleton } = input;
  if (!bind) return errors;
  const rest: Map<string, IAutoMovieHumanSharedSkeleton.ILine> = new Map();
  for (const line of skeleton.centerlines) rest.set(line.id, line);
  for (const [index, line] of bind.entries()) {
    const path: IAutoMovieHumanSharedSkeleton.ILine | undefined = rest.get(
      line.id,
    );
    function missing(reason: string): void {
      errors.push(
        humanFinding(
          "human.skinPreparation",
          "reference",
          ["bind", index],
          "a native path paired with its T path",
          reason,
          line.id,
        ),
      );
    }
    if (!path || path.region !== line.region || path.side !== line.side) {
      missing("Unknown, duplicated or differently sided bind path.");
      continue;
    }
    rest.delete(line.id);
    const joints: Map<AutoMovieHumanJointName, string> = new Map();
    for (const station of path.stations)
      for (const joint of station.joints) joints.set(joint, station.id);
    for (const station of line.stations)
      for (const joint of station.joints) {
        if (joints.get(joint) !== station.id)
          missing(`Unpaired bind joint ${joint} at ${station.id}.`);
        else joints.delete(joint);
      }
    for (const joint of joints.keys()) missing(`Missing bind joint ${joint}.`);
  }
  for (const id of rest.keys())
    errors.push(humanFinding("human.skinPreparation", "reference", ["bind"],
      "a native path for each T path", `Missing bind path ${id}.`, id));
  return errors;
}
