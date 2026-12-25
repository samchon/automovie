import type { IAutoMovieShotEasing } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { placementStations } from "./placementStations";

/**
 * The keys between which a placement moves, on the film clock.
 *
 * The film clock can round two shot seconds to one instant or overflow. Every
 * reader of the keys then compares the same numbers.
 *
 * @param origin Film second at which the shot clock reads zero.
 */
export function placementKeys(
  placement: Extract<IBinding["shot"]["placement"], { type: "move" | "keys" }>,
  origin: number,
): readonly {
  /** Seconds on the shot clock, as declared. */
  readonly declared: number;
  /** Film seconds. */
  readonly seconds: number;
  readonly easing?: IAutoMovieShotEasing;
  readonly around?: string;
  readonly aroundPath?: readonly (string | number)[];
  readonly goal: ReturnType<typeof placementStations>[number];
  /** Place of the station in the shot. */
  readonly path: readonly (string | number)[];
}[] {
  if (placement.type === "move") return [
    { declared: placement.start, seconds: origin + placement.start, goal: placement.from, path: ["placement", "from"],
      ...(placement.easing === undefined ? {} : { easing: placement.easing }),
      ...(placement.around === undefined ? {} : { around: placement.around, aroundPath: ["placement", "around"] }) },
    { declared: placement.end, seconds: origin + placement.end, goal: placement.to, path: ["placement", "to"] },
  ];
  return placement.keys.map(({ placement: goal, seconds, easing, around }, i) => ({
    declared: seconds,
    seconds: origin + seconds,
    goal,
    path: ["placement", "keys", i, "placement"],
    ...(easing === undefined ? {} : { easing }),
    ...(around === undefined || i === placement.keys.length - 1
      ? {}
      : { around, aroundPath: ["placement", "keys", i, "around"] }),
  }));
}
