import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitBody } from "./IGaitBody";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitMotion } from "./IGaitMotion";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitRoot } from "./IGaitRoot";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import type { IMassState } from "./IMassState";
import { layPressure } from "./layPressure";
import { placeLevel } from "./placeLevel";
import { prepareMassPath } from "./prepareMassPath";
import { settleRoot } from "./settleRoot";
import { soleHeading } from "./soleHeading";

/** The share of a turn one swinging foot adds to the root. */
interface ITurn {
  leave: number;
  land: number;
  degrees: number;
}

/**
 * Turn a sequence of steps into bearing windows, a root guide and an end.
 *
 * Every law of walking ends here, so the windows and the guide of one plan
 * cannot disagree.
 *
 * @param props.steps Steps ordered by `leave`, all within the plan.
 * @param props.velocity The root's velocity on entry; at rest when absent.
 * @param props.arrival The end's heading and the root from the middle between
 *   the last soles, in that heading. The entered relation of the root to the
 *   soles when absent.
 */
export function assembleGait(props: {
  entry: IGaitStance;
  body: IGaitBody;
  steps: readonly IGaitStep[];
  seconds: number;
  events: readonly IGaitEvent[];
  velocity?: IAutoMovieVector3;
  arrival?: { heading: number; root: IAutoMovieVector3 };
  on?: string;
}): IGaitPlan {
  const { entry, body, steps, seconds, events, arrival, on } = props;
  const contacts: IGaitContact[] = [];
  const feet: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = { left: entry.feet.left, right: entry.feet.right };
  const starts: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const slides: Partial<Record<AutoMovieHumanSide, number>> = {};
  function bear(side: AutoMovieHumanSide, end: number, leaves: boolean): void {
    const slide: number | undefined = slides[side];
    // Only a foot that leaves on entry has not borne. One that leaves as it lands
    // touches there, and one that lands at the end bears there for the next action.
    if (end > 0 || !leaves)
      contacts.push({ effector: `${side}Foot`, start: starts[side], end, place: feet[side], turn: "held",
        ...(slide !== undefined && { slide }) });
  }
  const turns: ITurn[] = [];
  let turned: number = entry.root.heading;
  for (const step of steps) {
    bear(step.side, step.leave, !step.slide);
    // The root stands between both soles, so each carries half of its turn.
    const degrees: number = Math3.shortestDegrees(soleHeading(step.place) - soleHeading(feet[step.side])) / 2;
    turns.push({ leave: step.leave, land: step.land, degrees });
    turned += degrees;
    feet[step.side] = step.place;
    starts[step.side] = step.slide ? step.leave : step.land;
    slides[step.side] = step.slide ? step.land - step.leave : undefined;
  }
  bear("left", seconds, false);
  bear("right", seconds, false);
  contacts.sort((a: IGaitContact, b: IGaitContact): number => a.start - b.start || a.end - b.end);

  // An entry that faces off its soles gives that difference up over the steps.
  const spare: number = arrival && steps.length
    ? Math3.shortestDegrees(arrival.heading - turned) / steps.length : 0;
  const heading: number = turned + spare * steps.length;
  const end: IGaitRoot = !steps.length ? entry.root : arrival
    ? { position: placeLevel(V.mean([feet.left.position, feet.right.position]), heading, arrival.root).position, heading }
    : settleRoot({ reference: entry, feet, heading })!;
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // A stance without a step holds the entered root, whatever its length.
  const path: (second: number) => IMassState = !steps.length
    ? (): IMassState => ({ position: end.position, velocity: still })
    : prepareMassPath({
      spans: layPressure({ entry, steps, seconds, root: body.root, rest: end.position }),
      frequency: Math.sqrt(Gravity.STANDARD / body.centreHeight),
      first: { position: entry.root.position, velocity: props.velocity ?? still },
      last: { position: end.position, velocity: still },
    }).read;
  function guide(second: number): IGaitMotion {
    let faced: number = entry.root.heading;
    let turning: number = 0;
    for (const { leave, land, degrees } of turns) {
      const share: number = Math3.clamp((second - leave) / (land - leave), 0, 1);
      faced += (degrees + spare) * Ease.smootherstep(share);
      turning += (degrees + spare) * Ease.smootherstepRate(share) / (land - leave);
    }
    return { ...path(second), heading: faced, turning };
  }
  return { seconds, contacts, guide, end, events, ...(on !== undefined && { on }) };
}
