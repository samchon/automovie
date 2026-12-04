import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";

import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { prepareHumanFootSwing } from "../../compose/internal/prepareHumanFootSwing";
import { prepareHumanLegArc } from "../../compose/internal/prepareHumanLegArc";
import { DANCE_FOOTWORK_BRUSH } from "./DANCE_FOOTWORK_BRUSH";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootRelax } from "../../compose/internal/prepareHumanFootRelax";
import { prepareHumanFootRelaxLoad } from "../../compose/internal/prepareHumanFootRelaxLoad";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanToesOnFloorRow } from "../../compose/internal/prepareHumanToesOnFloorRow";

/**
 * One foot's trajectory through its keys.
 * Parameter body: The dancer's body.
 * Parameter side: Which foot.
 * Parameter keys: The keys in time order; the first arrives at 0.
 * Parameter duration: The action's seconds.
 * Parameter support: What a bearing foot stands on.
 * Returns: The leg row, the contacts and the placement reader.
 */
export function danceFootworkFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  keys: readonly IAutoMovieMotionHumanDanceFootKey[],
  duration: number,
  support: IAutoMovieMotionHumanContactWindow["support"],
): IDanceFootworkFoot {
  function dwelt(
    key: IAutoMovieMotionHumanDanceFootKey,
    t: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return key.hold === undefined ? key.place : key.hold(t);
  }
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // A travel that lands on a bearing place (a step from another, or a
  // gesture closing to the floor) lifts before it travels and lands after
  // it stops; a brush or a gesture grazes the floor in passing, so its
  // rise follows the travel's own share, and a slide keeps to the floor.
  // Each travel between two keys is prepared once, as the keys are known.
  const travels: ((u: number) => IAutoMovieMotionHumanFoot.IPlacement)[] = [];
  for (let i: number = 0; i + 1 < keys.length; i++) {
    const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
    const next: IAutoMovieMotionHumanDanceFootKey = keys[i + 1]!;
    const from: IAutoMovieMotionHumanFoot.IPlacement = dwelt(key, key.leave);
    const to: IAutoMovieMotionHumanFoot.IPlacement = dwelt(next, next.time);
    if (next.bears && next.clearance > 0)
      travels.push(
        prepareHumanFootSwing(body, side, from, to, next.clearance),
      );
    else {
      const arc: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
        from,
        to,
        next.clearance,
      );
      travels.push((u: number): IAutoMovieMotionHumanFoot.IPlacement =>
        arc(share(Math.min(1, Math.max(0, u)))),
      );
    }
  }
  function placedAt(
    i: number,
    t: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
    if (t <= key.leave || i + 1 >= keys.length)
      return dwelt(key, Math.min(t, key.leave));
    const next: IAutoMovieMotionHumanDanceFootKey = keys[i + 1]!;
    const u: number = (t - key.leave) / Math.max(1e-9, next.time - key.leave);
    return travels[i]!(u);
  }
  const lastOf: (t: number) => number = prepareLast(keys);
  function placed(t: number): IAutoMovieMotionHumanFoot.IPlacement {
    return placedAt(lastOf(t), t);
  }
  // A key holds in `[at, leave)`; the last key's leave ends the whole, which
  // is read at it.
  function holds(i: number, t: number): boolean {
    const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
    return key.time <= t && (i + 1 === keys.length ? t <= key.leave : t < key.leave);
  }
  function gesturing(i: number, t: number): boolean {
    const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
    return !key.bears && key.hold !== undefined && holds(i, t);
  }
  function standing(i: number, t: number): boolean {
    return keys[i]!.bears && holds(i, t);
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  for (const key of keys)
    if (key.bears && key.leave > key.time)
      contacts.push({
        part: `${side}Foot`,
        kind: key.hold === undefined ? "plant" : "pivot",
        start: Math.max(0, key.time / duration),
        end: Math.min(1, key.leave / duration),
        support,
      });
    // A brush touches the floor in passing: a strike, not a plant.
    else if (!key.bears && key.leave === key.time && key.clearance > 0)
      contacts.push({
        part: `${side}Foot`,
        kind: "strike",
        start: Math.max(0, (key.time - DANCE_FOOTWORK_BRUSH) / duration),
        end: Math.min(1, (key.time + DANCE_FOOTWORK_BRUSH) / duration),
        support,
      });
  // A travel with no clearance keeps the foot on the floor: it slides,
  // bearing as it goes (the moonwalk's backslide, a rise onto the ball).
  for (let i: number = 0; i + 1 < keys.length; i++) {
    const start: number = keys[i]!.leave;
    const next: IAutoMovieMotionHumanDanceFootKey = keys[i + 1]!;
    if (next.clearance === 0 && next.time > start)
      contacts.push({
        part: `${side}Foot`,
        kind: "bear",
        start: Math.max(0, start / duration),
        end: Math.min(1, next.time / duration),
        support,
      });
  }
  // The floor under the feet, read at the first key's ball.
  const floor: number = prepareHumanFootPoint(
    body,
    side,
    "ball",
  )()(keys[0]!.place).y;
  const relax: ReturnType<typeof prepareHumanFootRelax> =
    prepareHumanFootRelax(body, side);
  // The weight each key's foot bears, from its arrival to its departure.
  const loads: ReturnType<typeof prepareHumanFootRelaxLoad>[] = keys.map(
    (
      key: IAutoMovieMotionHumanDanceFootKey,
      i: number,
    ): ReturnType<typeof prepareHumanFootRelaxLoad> =>
      prepareHumanFootRelaxLoad(
        i + 1 < keys.length ? key.leave : Infinity,
        key.time,
      ),
  );
  const leg: IAutoMovieMotionHumanPrimitive = placeHumanLeg({
    body,
    side,
    start: 0,
    end: duration,
    // A foot keeps within the dorsal range of the weight it bears,
    // shedding it before it lifts.
    placement: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      const i: number = lastOf(t);
      // A gesture the law holds in the air (a retiré at the knee) is its
      // own placement, the foot turned as the law turns it.
      return gesturing(i, t)
        ? placedAt(i, t)
        : relax(posture, placedAt(i, t), standing(i, t) ? loads[i]!(t) : 0);
    },
    planted: (t: number): boolean => standing(lastOf(t), t),
  });
  // A foot risen on its ball at the floor bends its toes back by the heel's
  // lift, so they lie on the floor (as `AutoMovieMotionHumanRise` does).
  return {
    primitive: prepareHumanToesOnFloorRow(
      body,
      side,
      leg,
      (): number => floor,
    ),
    contacts,
    placed,
  };
}

/**
 * The last key arrived by a second (the first when none has).
 */
function prepareLast(
  keys: readonly IAutoMovieMotionHumanDanceFootKey[],
): (t: number) => number {
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      keys.length,
      (i: number): number => keys[i]!.time,
    );
  return (t: number): number => Math.max(0, firstAfter(t) - 1);
}
