import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionManner,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGaitBody } from "./IGaitBody";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitFootprint } from "./IGaitFootprint";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import type { IGaitTread } from "./IGaitTread";
import { assembleGait } from "./assembleGait";
import { fillDuration } from "./fillDuration";
import { placeLevel } from "./placeLevel";
import { settleSteps } from "./settleSteps";
import { soleHeading } from "./soleHeading";
import { timeSteps } from "./timeSteps";

// Riener, Rabuffetti and Frigo 2002, Gait and Posture 15:32, ten healthy men on
// flights of 24, 30 and 42 degrees: a gait cycle of 1.40 to 1.47 s ascending and
// 1.19 to 1.22 s descending, a stance of 59.6 to 63.7 percent of it. Each value
// is the middle of its range, since none of them ordered by the inclination.
const CYCLE: Readonly<Record<"up" | "down", number>> = { up: 1.435, down: 1.205 };
const STANCE: number = 0.6165;

/**
 * Plan a climb over a flight's treads, up or down, to both feet on the last.
 *
 * The middle of each sole lands on the middle of its tread. A sole too long for
 * the tread keeps its bearing end on it: the toes ascending, the heel
 * descending. The last tread opens onto the landing, where the whole sole
 * stands past the edge.
 *
 * @param props.entry The stance before the first tread, in the treads' frame.
 * @param props.pattern One foot on each tread, or both.
 * @param props.steps The declared clock and setback. The measured cadence, and
 *   no setback, when absent.
 * @param props.clearance Metres that a swinging sole keeps over each edge it crosses.
 * @param props.seconds The duration to fill, in place of the measured cadence.
 * @param props.on The prop whose frame the entry and the treads are given in.
 * @returns The plan, with `toeOff<n>` and `treadContact<n>`. A timing refusal
 *   names the seconds that the duration misses.
 */
export function planStairs(props: {
  entry: IGaitStance;
  body: IGaitBody;
  treads: readonly IGaitTread[];
  pattern: "stepOverStep" | "stepByStep";
  lead: AutoMovieHumanSide;
  steps?: Omit<IAutoMovieMotionHumanClimbStairs.ISteps, "clearance">;
  clearance: number;
  manner?: Pick<IAutoMovieMotionManner, "pace" | "effort">;
  seconds?: number;
  on?: string;
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { entry, body, treads, pattern, lead, steps: declared, clearance, manner, seconds: agreed, on } = props;
  const floor: number = V.mean([entry.feet.left.position, entry.feet.right.position]).y;
  const up: boolean = treads[0]!.place.position.y > floor;
  const prints: IGaitFootprint[] = [];
  // The near edge of each tread, as high as a sole has to pass over it.
  const edges: IAutoMovieVector3[] = treads.map(({ place, depth }: IGaitTread, level: number): IAutoMovieVector3 => ({
    ...Rigid.preparePoint(place)({ x: 0, y: 0, z: -depth / 2 }),
    y: Math.max(place.position.y, treads[level - 1]?.place.position.y ?? floor) + clearance,
  }));
  const crossed: (readonly IAutoMovieVector3[])[] = [];
  // The tread that each foot stands on, the floor before them.
  const stands: Record<AutoMovieHumanSide, number> = { left: -1, right: -1 };
  let side: AutoMovieHumanSide = lead;
  for (const [level, tread] of treads.entries()) {
    const last: boolean = level === treads.length - 1;
    const place: IAutoMovieRigidTransform = {
      ...tread.place, position: Rigid.preparePoint(tread.place)({ x: 0, y: 0, z: setback(tread.depth, last) }),
    };
    const paired: boolean = pattern === "stepByStep" || last;
    for (let k: number = 0; k < (paired ? 2 : 1); ++k) {
      const sign: number = side === "left" ? 1 : -1;
      const heading: number = soleHeading(place);
      prints.push({ side, length: 0, place: {
        position: placeLevel(place.position, heading, { x: sign * body.spacing / 2, y: 0, z: 0 }).position,
        rotation: placeLevel(place.position, heading + sign * body.toeOut, place.position).rotation,
      } });
      crossed.push(edges.slice(stands[side] + 1, level + 1));
      stands[side] = level;
      side = side === "left" ? "right" : "left";
    }
  }
  // Metres from the tread's middle to the sole's, along the climb.
  function setback(depth: number, last: boolean): number {
    const edge: number = declared?.edge ?? 0;
    const spare: number = (depth - body.soleLength) / 2;
    if (spare >= edge) return 0;
    return up && !last ? spare - edge : edge - spare;
  }

  const heading: number = soleHeading(treads.at(-1)!.place);
  function finish(steps: readonly IGaitStep[], seconds: number): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
    const events: IGaitEvent[] = steps.flatMap((step: IGaitStep, k: number): IGaitEvent[] => [
      { name: "toeOff" + (k + 1), second: step.leave }, { name: "treadContact" + (k + 1), second: step.land },
    ]);
    return { success: true, value: assembleGait({
      // A tread is met with the forefoot or the whole sole and not with the heel
      // (McFadyen and Winter 1988, J Biomech 21:733).
      entry, body, steps: steps.map((step: IGaitStep, k: number): IGaitStep => ({ ...step, landing: { over: crossed[k]!, flat: "lands" } })),
      seconds, events, arrival: { heading, root: body.root }, ...(on !== undefined && { on }),
    }) };
  }
  function late(missing: number): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
    return motionFailure("motion.stepClimb", "timing", agreed!, "at least " + (agreed! + missing) + " seconds",
      "The flight needs " + missing + " more seconds.");
  }

  if (declared) {
    const { period, swing, settle } = declared;
    const steps: IGaitStep[] = timeSteps(prints, prints.map((): number => period), swing, (1 - swing) * period);
    const seconds: number = steps.at(-1)!.land + settle;
    return agreed !== undefined && seconds > agreed ? late(seconds - agreed) : finish(steps, agreed ?? seconds);
  }
  // Two steps make a cycle, and the foot swings for what its stance leaves.
  const swing: number = 2 * (1 - STANCE);
  function time(period: number): { steps: IGaitStep[]; seconds: number } {
    return settleSteps({ entry, body, heading, steps: timeSteps(prints, prints.map((): number => period), swing, 0) });
  }
  const { pace = 1, effort } = manner ?? {};
  if (agreed === undefined) {
    const { steps, seconds } = time(CYCLE[up ? "up" : "down"] / 2 * (1 - 0.3 * (effort?.time ?? 0)) / pace);
    return finish(steps, seconds);
  }
  // One swing alone outlasts the duration at the longest period.
  const { period, missing } = fillDuration((value: number): number => time(value).seconds, agreed, 2 * agreed / swing);
  return missing > 0 ? late(missing) : finish(time(period).steps, agreed);
}
