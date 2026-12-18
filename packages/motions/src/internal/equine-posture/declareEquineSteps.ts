import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EQUINE_LIMB_LINKS } from "./EQUINE_LIMB_LINKS";

/**
 * State a stand moved hoof by hoof over the entry and settled over the exit.
 *
 * A stepping hoof passes 0.08 m above its path: authored.
 *
 * @param props The horse and the act's phases.
 * @param steps The hooves of each step, how far from their first places they
 *   land, and the trunk's pitch while they swing.
 * @returns The keyed postures, ending where the last step lands.
 */
export function declareEquineSteps(
  props: IAutoMovieMotionEquine.IPhases,
  steps: readonly {
    limbs: readonly AutoMovieQuadrupedLimb[];
    point: IAutoMovieVector3;
    pitch?: number;
  }[],
): IAutoMovieMotionMovementLeggedPose {
  const keys: IAutoMovieMotionLegged.IPoseKey[] = [
    { time: props.start, posture: "stand", stop: true },
  ];
  const places: Map<string, IAutoMovieVector3> = new Map();
  const reaches = (): IAutoMovieMotionLegged.IPoseReach[] =>
    [...places].map(([effector, point]: [string, IAutoMovieVector3]) => ({
      effector,
      point,
      frame: "rest",
    }));
  for (const [index, step] of steps.entries()) {
    for (const limb of step.limbs)
      places.set(limb, { ...step.point, y: step.point.y + 0.08 });
    keys.push({
      time: props.start + ((index + 0.5) / steps.length) * props.entry,
      posture: "stand",
      planted: (
        Object.keys(EQUINE_LIMB_LINKS) as AutoMovieQuadrupedLimb[]
      ).filter(
        (limb: AutoMovieQuadrupedLimb): boolean => !step.limbs.includes(limb),
      ),
      reaches: reaches(),
      pitch: step.pitch,
    });
    for (const limb of step.limbs) places.set(limb, step.point);
    keys.push({
      time: props.start + ((index + 1) / steps.length) * props.entry,
      posture: "stand",
      reaches: reaches(),
    });
  }
  keys.push({
    time: props.start + props.entry + props.hold + props.exit,
    posture: "stand",
    reaches: reaches(),
    stop: true,
  });
  return {
    type: "leggedPose",
    entity: props.entity,
    table: props.table,
    body: props.body,
    ground: props.ground,
    keys,
  };
}
