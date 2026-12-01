import type { IHumanInputSpeed } from "./IHumanInputSpeed";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";

/*
 * How far a live input can move over a span, by the speed its caller knows.
 */
export function travelHumanInput(
  span: IHumanTravelSpan,
  input: string | undefined,
): IHumanTravel {
  const speed: IHumanInputSpeed | undefined = span.speeds.find(
    (own: IHumanInputSpeed): boolean => own.input === input,
  );
  return {
    place: (speed?.place ?? 0) * (span.to - span.from),
    turn: (speed?.turn ?? 0) * (span.to - span.from),
  };
}
