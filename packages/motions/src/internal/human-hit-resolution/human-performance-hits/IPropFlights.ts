import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

/** A prop and the flights resolved for it in one hit solve. */
export interface IPropFlights {
  readonly prop: IAutoMovieMotionHumanProp;
  readonly flown: readonly IAutoMovieMotionHumanPropFlight.IFlight[];
}
