import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/** Resolve possession at entry, across both hands unless a side is specified. */
export function holdsEntryProp(
  holds: IAutoMovieMotionHumanActionContext["entry"]["holds"],
  prop: string,
  side?: AutoMovieHumanSide,
): boolean {
  return side === undefined
    ? Object.values(holds).includes(prop)
    : holds[side] === prop;
}
