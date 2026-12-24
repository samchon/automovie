import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { IStepClock } from "./IStepClock";
import type { IStepInput } from "./IStepInput";

export function prepareStepClock({
  part, entry, edge, top, measure, needsTiming = true,
}: IStepInput): IAutoMovieResult<IStepClock, Registry.IRelative<string>, null> {
  const { times, timing, advance, onto, obstacle, lead = "right" } = part.props;
  const owner: string = "motion.stepOver";
  const errors: Registry.IRelative<string>[] = [];
  const names: Set<string> = new Set();
  for (
    const key of
    ["leadToeOff", "leadContact", "trailToeOff", "trailContact"] as const
  ) {
    const name: string = times[key];
    if (!name || names.has(name))
      errors.push(motionFinding(owner, "reference", ["props", "times", key], name,
        "a distinct swing boundary", "A crossing needs four unambiguous instants.", "Name each instant once."));
    names.add(name);
  }
  if (onto)
    errors.push(motionFinding(owner, "service", ["props", "onto"], onto.prop,
      "a measured landing surface", "The crossing has no placed support beyond the obstacle.",
      "Supply a crossing that lands on the entered floor."));
  if (!(advance > 0 && advance <= Number.MAX_VALUE))
    errors.push(motionFinding(owner, "range", ["props", "advance"], advance,
      "a positive translation in metres", "The landing distance is invalid.", "Specify the forward advance."));
  if (needsTiming && !timing)
    errors.push(motionFinding(owner, "service", ["props", "timing"], obstacle,
      "timing for all five crossing phases", "The obstacle geometry does not determine a standing stride's tempo.",
      "Declare the crossing times or bind the phase lengths directly."));
  if (needsTiming && timing)
    for (
      const key of
      ["prepare", "leadSwing", "transfer", "trailSwing", "settle"] as const
    )
      if (!(timing[key] > 0 && timing[key] <= Number.MAX_VALUE))
        errors.push(motionFinding(owner, "timing", ["props", "timing", key], timing[key],
          "positive seconds", "The phase has no positive duration.", "Supply its duration in seconds."));

  // The ledge is the near edge. Reflect it about the top centre to recover
  // the far edge in the actor's frame, independent of the prop's root.
  const relative: ReturnType<typeof Rigid.prepareRelative> = Rigid.prepareRelative(
    entry,
  );
  const front: Frame = relative(edge);
  const centre: Frame = relative(top);
  const near: number = front.position.z;
  const far: number = centre.position.z + (centre.position.z - near);
  const height: number = centre.position.y;
  const site: number = Tolerance.FILM_SITE;
  // Compare the represented turn with pi. The scalar component of an
  // axis-angle half turn is cos(pi / 2), which need not round to zero.
  const facing: number = Q.angle(centre.rotation, Q.identity());
  if (entry.rotation.x || entry.rotation.z || centre.rotation.x || centre.rotation.z ||
      facing !== Math.PI ||
      !(Math.abs(front.position.x) <= site && Math.abs(centre.position.x) <= site &&
        Math.abs(front.position.y - height) <= site && near > 0 && far > near &&
        far <= Number.MAX_VALUE && height > 0))
    errors.push(motionFinding(owner, "parameter", ["props", "obstacle"], obstacle,
      "a level top with a centred near edge facing the performer",
      `The ledge spans ${near} to ${far} m at height ${height} m with a facing error of ` +
        `${Math.PI - facing} radians.`, "Align its ledge across the path."));
  if (errors.length) return { success: false, value: null, errors };

  // jrl-walkgen ec75f4e83862 StepOverPlanner.cpp:352-397,427-451,
  // tests/TestFootPrintPGInterface.cpp:846-862. Bound the double stance
  // by the entered toe and landed heel. The rig then checks each sole.
  if (!(near > measure.footLength - measure.heel && advance - measure.heel > far &&
      advance / 2 < measure.thigh + measure.shank && height <= 0.55 * measure.hipHeight))
    return motionFailure(owner, "reach", obstacle, "a low obstacle between the two footprints",
      "The entered stance and landing cannot span this obstacle.", ["props", "obstacle"]);
  const exit: Frame = {
    position: Rigid.preparePoint(entry)({ x: 0, y: 0, z: advance }),
    rotation: Q.copy(entry.rotation),
  };
  if (!(Math.abs(exit.position.x) <= Number.MAX_VALUE && Math.abs(exit.position.z) <= Number.MAX_VALUE &&
      (exit.position.x !== entry.position.x ||
        exit.position.z !== entry.position.z)))
    return motionFailure(owner, "range", advance, "a distinct landing in world metres",
      "The placement cannot represent this stride.", ["props", "advance"]);
  // IOver specifies the height limit above and 0.1 m of sole clearance
  // independent of obstacle height (Patla and Rietdyk, Gait Posture 1:45).
  const plan: IStepClock = {
    entry,
    exit,
    times,
    lead,
    near,
    far,
    advance,
    height,
    clearance: 0.1,
  };
  if (!needsTiming || !timing) return { success: true, value: plan };
  const off: number = timing.prepare;
  const land: number = off + timing.leadSwing;
  const trail: number = land + timing.transfer;
  const touch: number = trail + timing.trailSwing;
  const seconds: number = touch + timing.settle;
  if (
    !(off < land &&
    land < trail &&
    trail < touch &&
    touch < seconds &&
    seconds <= Number.MAX_VALUE)
  )
    return motionFailure(owner, "timing", obstacle, "representable crossing instants",
      "The action clock loses a crossing phase.", ["props", "timing"]);
  return {
    success: true,
    value: {
      ...plan,
      seconds,
      anchors: {
        [times.leadToeOff]: off,
        [times.leadContact]: land,
        [times.trailToeOff]: trail,
        [times.trailContact]: touch,
      },
    },
  };
}
