import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryUnitStepOperations as Ease,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IFootWindow } from "./IFootWindow";
import type { IGaitFooting } from "./IGaitFooting";
import { turnAbout } from "./turnAbout";

/**
 * Read where both feet stand at an instant from their declared bearings.
 *
 * The bearings are folded in time order, so an action's end is known before any
 * pose of it is solved.
 *
 * @param props.entry The feet as the action is entered.
 * @param props.windows The declared bearings, in any order. A foot without one
 *   stays as it was entered.
 * @param props.second The instant. A foot still bears at the end of its window.
 */
export function foldFootWindows(props: {
  entry: IGaitFooting;
  windows: readonly IFootWindow[];
  second: number;
}): IGaitFooting {
  const { entry, windows, second } = props;
  function fold(side: AutoMovieHumanSide): IGaitFooting[AutoMovieHumanSide] {
    const own: readonly IFootWindow[] = windows
      .filter((window: IFootWindow): boolean => window.side === side && window.start <= second)
      .sort((a: IFootWindow, b: IFootWindow): number => a.start - b.start);
    if (!own.length) return entry[side];
    let place: IAutoMovieRigidTransform | null = entry[side].place;
    let until: number = entry[side].bears ? 0 : -1;
    for (const { start, end, socket, target, heading = 0, pivot = 0 } of own) {
      if (target) place = turnAbout(target, { x: 0, y: 0, z: 0 }, heading, socket);
      // Nothing states where a foot that was in the air comes down.
      else if (until < start) place = null;
      until = Math.max(until, end);
      if (place && pivot) {
        const share: number = Ease.smootherstep(Math3.clamp((second - start) / (end - start), 0, 1));
        place = turnAbout(place, socket, pivot * share, socket);
      }
    }
    const bears: boolean = second <= until;
    return { bears, place: bears ? place : null };
  }
  return { left: fold("left"), right: fold("right") };
}