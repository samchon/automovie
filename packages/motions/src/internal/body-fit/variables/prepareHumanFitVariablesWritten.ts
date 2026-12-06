import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IWritten } from "./prepare-human-fit-variables-written/IWritten";
import type {
  IWrittenRoot,
} from "./prepare-human-fit-variables-written/IWrittenRoot";
import type {
  IWrittenHeading,
} from "./prepare-human-fit-variables-written/IWrittenHeading";
import type { ITurned } from "./prepare-human-fit-variables-written/ITurned";
import { ZERO_TUPLE } from "../../reference-frames/ZERO_TUPLE";

/**
 * The posture the variables write over another.
 * Parameter variables: The variables.
 * Parameter posture: The posture written over.
 * Returns: The reader of the posture with the values written, by its joint
 * angles alone, from the values.
 */
export function prepareHumanFitVariablesWritten(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  posture: IAutoMovieMotionHumanPosture,
): (x: Float64Array) => IAutoMovieMotionHumanPosture {
  const places: IWritten<keyof IWrittenRoot>[] = [];
  const headings: IWritten<keyof IWrittenHeading>[] = [];
  const turned: ITurned[] = [];
  const turnedAt: (ITurned | undefined)[] = [];
  variables.forEach(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number): void => {
      if (v.kind === "place") places.push({ axis: v.axis, i });
      else if (v.kind === "heading") headings.push({ axis: v.axis, i });
      else {
        const joint: ITurned | undefined = turnedAt[AutoMovieEngineBoneIndex[v.bone]];
        if (joint === undefined) {
          const made: ITurned = {
            bone: v.bone,
            was: posture.joints[v.bone] ?? ZERO_TUPLE,
            axes: [{ axis: v.axis, i }],
          };
          turned.push(made);
          turnedAt[AutoMovieEngineBoneIndex[v.bone]] = made;
        } else joint.axes.push({ axis: v.axis, i });
      }
    },
  );
  return (x: Float64Array): IAutoMovieMotionHumanPosture => {
    const root: IWrittenRoot = { ...posture.root };
    const heading: IWrittenHeading = {
      yaw: posture.yaw,
      pitch: posture.pitch,
      roll: posture.roll,
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const { axis, i } of places) root[axis] = x[i]!;
    for (const { axis, i } of headings) heading[axis] = x[i]!;
    for (const { bone, was, axes } of turned) {
      const set: [number, number, number] = [was[0], was[1], was[2]];
      for (const { axis, i } of axes) set[axis] = x[i]!;
      joints[bone] = set;
    }
    return { ...posture, root, ...heading, joints, limbs: {} };
  };
}
