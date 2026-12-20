import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "../model/humanFinding";

// Project the paired native stations into the source chart. The shared rig
// supplies the parent order. Chart landmarks have no registration tolerance
// or fitted offset, so compare in metres under the original unit conversion.
export function registeredHumanBind(
  skeleton: IAutoMovieHumanSharedSkeleton,
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[],
  landmarks: ReadonlyMap<AutoMovieHumanJointName, AutoMovieVector3Tuple>,
  producer: string,
): IAutoMovieResult<IAutoMovieHumanCalibrationBone[], ReturnType<typeof humanFinding>, null> {
  const errors: ReturnType<typeof humanFinding>[] = [];
  const byJoint: Map<AutoMovieHumanJointName, IAutoMovieHumanCalibrationBone> = new Map();
  function point(p: IAutoMovieVector3): AutoMovieVector3Tuple {
    return [1000 * p.z, 1000 * p.y, 1000 * p.x];
  }
  for (const [i, line] of bind.entries())
    for (const [j, station] of line.stations.entries()) {
      if (!station.joints.length) continue;
      const next: IAutoMovieHumanSharedSkeleton.IStation | undefined = line.stations[j + 1];
      if (!next) continue;
      const p: IAutoMovieVector3 = station.position;
      const position: AutoMovieVector3Tuple = point(p);
      for (const joint of station.joints) {
        const mark: AutoMovieVector3Tuple | undefined = landmarks.get(joint);
        if (mark && (p.x !== mark[2] / 1000 || p.y !== mark[1] / 1000 || p.z !== mark[0] / 1000))
          errors.push(humanFinding(producer, "unsupported", ["bind", i, "stations", j, "position"],
            "the native landmark of the same neutral chart",
            `The ${joint} bind centre differs from its construction landmark.`, joint));
        // The foot's long axis ends at the ball, beyond the midfoot control.
        const toward: AutoMovieVector3Tuple = point(
          joint === "leftFoot" || joint === "rightFoot" ? line.stations.at(-1)!.position : next.position,
        );
        byJoint.set(joint, { bone: joint, parent: null, position, toward, tip: null });
      }
    }
  const bones: IAutoMovieHumanCalibrationBone[] = [];
  const parents: Set<AutoMovieHumanJointName> = new Set();
  for (const { bone, parent } of skeleton.bones) {
    const entry: IAutoMovieHumanCalibrationBone | undefined = byJoint.get(bone);
    if (!entry) {
      errors.push(humanFinding(producer, "reference", ["bind"], "a directed bind station",
        `Missing bind centre or endpoint for ${bone}.`, bone));
      continue;
    }
    entry.parent = parent;
    if (parent) parents.add(parent);
    bones.push(entry);
  }
  for (const [joint, entry] of byJoint)
    if (!parents.has(joint)) entry.tip = entry.toward;
  return errors.length ? { success: false, value: null, errors } : { success: true, value: bones };
}
