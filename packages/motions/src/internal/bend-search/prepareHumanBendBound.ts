import { type AutoMovieEngineKinematicsTypes } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { HUMAN_BEND_STRAIN_UNMADE } from "../bend-strain/HUMAN_BEND_STRAIN_UNMADE";
import type { IHumanBendBoundProps } from "./IHumanBendBoundProps";
import { prepareHumanBendUnmadeBound } from "./prepareHumanBendUnmadeBound";
import { prepareShoulder } from "./prepareShoulder";

/**
 * Prepare the bound of one sweep's joint and strain.
 *
 * @param props The fixed joint and strain terms.
 * @returns The engine's bound reader: given a branch's upper-arm rotation by
 *   swivel (degrees) and its poser, the bound of every candidate's strain at
 *   a swivel from `low` to `high` degrees.
 */
export function prepareHumanBendBound(
  props: IHumanBendBoundProps,
): NonNullable<
  AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]
> {
  const shouldered: (
    upper: (swivel: number) => IAutoMovieQuaternion,
  ) => (low: number, high: number) => number = prepareShoulder(props);
  if (props.hand === undefined)
    return (
      upper: (swivel: number) => IAutoMovieQuaternion,
    ): ((low: number, high: number) => number) => shouldered(upper);
  const unmade: | ((
      upper: (swivel: number) => IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ) => (low: number, high: number) => number)
  | null = prepareHumanBendUnmadeBound(props.hand);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
    posed: Parameters<
      NonNullable<
        AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]
      >
    >[1],
  ): ((low: number, high: number) => number) => {
    const shoulder: (low: number, high: number) => number = shouldered(upper);
    // Where the turn is certified unmade on the whole arc, the strain is
    // `UNMADE` plus an excess at least the certified one; elsewhere it is
    // at least the shoulder's share or `UNMADE`, whichever is less.
    if (unmade === null)
      return (low: number, high: number): number =>
        Math.min(shoulder(low, high), HUMAN_BEND_STRAIN_UNMADE);
    const excess: (low: number, high: number) => number = unmade(
      upper,
      posed(0).lower,
    );
    return (low: number, high: number): number => {
      const left: number = excess(low, high);
      return left > 0
        ? HUMAN_BEND_STRAIN_UNMADE + left
        : Math.min(shoulder(low, high), HUMAN_BEND_STRAIN_UNMADE);
    };
  };
}
