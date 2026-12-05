import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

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
            was: posture.joints[v.bone] ?? ZERO_JOINT,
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

/**
 * The existing absent-joint clinical zero, borrowed only while constructing a
 * fresh owned tuple.
 */
const ZERO_JOINT: readonly [number, number, number] = [0, 0, 0];

/**
 * The axis a variable writes, and the variable's index.
 */
interface IWritten<Axis> {
  axis: Axis;
  i: number;
}

/**
 * A joint the variables turn, as the posture had it.
 */
interface ITurned {
  bone: AutoMovieHumanoidBone;
  was: readonly [number, number, number];
  axes: IWritten<0 | 1 | 2>[];
}

type IWrittenHeading = { yaw: number; pitch: number; roll: number };

type IWrittenRoot = { x: number; y: number; z: number };
