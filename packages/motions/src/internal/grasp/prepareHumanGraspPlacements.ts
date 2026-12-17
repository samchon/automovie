import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { graspPlacement } from "./graspPlacement";
import { graspPreference } from "./graspPreference";

/** Prepare wrist frames in the search's turn-major order for fixed targets. */
export function prepareHumanGraspPlacements(
  turns: readonly number[],
  tilts: readonly number[],
  at: (turn: number) => (tilt: number) => IAutoMovieMotionHumanHand.IWrist,
  previous: readonly IHumanGraspPlacement[] = [],
  defer: boolean = false,
): readonly IHumanGraspPlacement[] {
  // Only immutable private targets opt into reading a turn or wrist
  // when a bound first admits it. Keep ordinary callbacks in input order.
  type Angle = number | "-0";
  function angle(value: number): Angle {
    return Object.is(value, -0) ? "-0" : value;
  }
  // A grip choice may contribute just its declared wrist. A pickup can
  // widen a whole family, retaining the first match for each exact pair.
  const single: IHumanGraspPlacement | undefined =
    previous.length === 1 ? previous[0] : undefined;
  const indexed: Map<Angle, Map<Angle, IHumanGraspPlacement>> | undefined =
    previous.length > 1 ? new Map() : undefined;
  if (indexed !== undefined)
    for (const placement of previous) {
      const { turn, tilt }: IHumanGraspPlacement = placement;
      let row: Map<Angle, IHumanGraspPlacement> | undefined = indexed.get(
        angle(turn),
      );
      if (row === undefined) {
        row = new Map();
        indexed.set(angle(turn), row);
      }
      if (!row.has(angle(tilt))) row.set(angle(tilt), placement);
    }
  return turns.flatMap((turn: number): IHumanGraspPlacement[] => {
    let goal: ReturnType<typeof at> | undefined;
    const row: Map<Angle, IHumanGraspPlacement> | undefined = indexed?.get(angle(turn));
    return tilts.map((tilt: number): IHumanGraspPlacement => {
      const known: IHumanGraspPlacement | undefined =
        single !== undefined && Object.is(single.turn, turn) && Object.is(single.tilt, tilt)
          ? single : row?.get(angle(tilt));
      if (known !== undefined) return known;
      if (defer) {
        let value: IAutoMovieMotionHumanHand.IWrist | undefined;
        return {
          turn,
          tilt,
          preference: graspPreference(turn, tilt),
          get wrist(): IAutoMovieMotionHumanHand.IWrist {
            goal ??= at(turn);
            value ??= goal(tilt);
            return value;
          },
        };
      }
      goal ??= at(turn);
      return graspPlacement(turn, tilt, goal(tilt));
    });
  });
}
