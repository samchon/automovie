import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Copy original demands and apply one world-metre displacement per goal.
 */
export function prepareHumanPostureRawTranslated(
  source: IAutoMovieMotionHumanPosture,
): (root: IAutoMovieVector3) => IAutoMovieMotionHumanPosture {
  const limbs = (["leftLeg", "rightLeg", "leftArm", "rightArm"] as const)
    .map((limb) => ({ limb, goal: source.limbs[limb] }))
    .filter(
      ({ goal }, k, all): boolean =>
        goal !== undefined &&
        goal.on === undefined &&
        all.findIndex((other): boolean => other.goal === goal) === k,
    );
  const digits = (
    Object.entries(source.digits ?? {}) as [
      keyof NonNullable<IAutoMovieMotionHumanPosture["digits"]>,
      NonNullable<IAutoMovieMotionHumanPosture["digits"]>[keyof NonNullable<
        IAutoMovieMotionHumanPosture["digits"]
      >],
    ][]
  ).filter(
    ([, goal], k, all): boolean =>
      goal !== undefined &&
      goal.on === undefined &&
      limbs.every((other): boolean => (other.goal as object) !== goal) &&
      all.findIndex(([, other]): boolean => other === goal) === k,
  );
  return (root: IAutoMovieVector3): IAutoMovieMotionHumanPosture => {
    const out: IAutoMovieMotionHumanPosture = structuredClone(source);
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      root,
      source.root,
    );
    out.root = { ...root };
    for (const { limb } of limbs) {
      const goal = out.limbs[limb]!;
      goal.point = AutoMovieEngineVector3.add(goal.point, delta);
      goal.bend = AutoMovieEngineVector3.add(goal.bend, delta);
    }
    for (const [digit] of digits) {
      const goal = out.digits![digit]!;
      goal.point = AutoMovieEngineVector3.add(goal.point, delta);
    }
    if (out.rotation !== undefined)
      out.rotation.about = AutoMovieEngineVector3.add(out.rotation.about, delta);
    return out;
  };
}
