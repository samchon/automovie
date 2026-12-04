import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieMotionHumanManoeuvreWheel,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { RUN_GAITS } from "../../internal/gait-admission/RUN_GAITS";
import { WALK_FROUDE } from "../../internal/gait-admission/WALK_FROUDE";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_GAIT_MARCH,
  humanGaitDoubleTime,
  humanGaitMarch,
  HUMAN_GAIT_DOUBLE,
} from "../../internal/locomotion/HumanGait";
import { run } from "../../internal/locomotion/run";
import { walk } from "../../internal/locomotion/walk";
import { HUMAN_MANOEUVRES } from "../../internal/ensemble/HUMAN_MANOEUVRES";
import { HumanFormation } from "./HumanFormation";
import { manoeuvreCrossings } from "./manoeuvreCrossings";
import { manoeuvreSteered } from "./manoeuvreSteered";
import { manoeuvreWheel } from "./manoeuvreWheel";

/*
 * Manoeuvres planned as each member's own travel, and appended to the members'
 * chains.
 *
 * A plan decides, per member, which new slot it takes, when after the word it
 * steps off, the way it goes and how it stands on arrival; it writes no motion.
 * File order is kept by every drill rule; only `nearest` reassigns, because a
 * formed unit's men keep their files and a crowd does not. Before any member is
 * planned, the ways are checked in time: two members whose ways bring them
 * closer than their summed shoulder half breadths, and closer than they stand
 * in either formation, at any 1/24 s instant refuse the manoeuvre, unless its
 * rule leaves crossings to the crowd's steering or wheels the formation
 * rigidly, each member keeping its slot of the turning formation
 * (`manoeuvreWheel`). A unit keeps together: a straight or slanting way is
 * marched at the slowest member's pace, each member keeping its place on it as
 * a station, so the ways are checked, and walked, as those places move. A
 * member's step-off is the drill order's delay here plus its own response
 * latency, drawn when the sync places it.
 */
export namespace HumanManoeuvre {
  /*
   * Seconds between two blocks or ranks stepping off in turn: one step at the
   * drill's quick time, 60 over `HumanGait.MARCH.cadence` (provisional: the
   * drill books give the order, not the interval).
   */
  export const INTERVAL: number = 60 / HUMAN_GAIT_MARCH.cadence;

  /*
   * Seconds between two kept points of a steered way (provisional: about a
   * stride).
   */
  export const STEERED: number = 0.5;

  /*
   * How many times the longest straight way's walking time a steered re-form is
   * given (provisional: room to go round).
   */
  export const SPAN: number = 3;

  /*
   * One member's walk to its new slot.
   */
  export interface IWalk {
    /*
     * The member.
     */
    member: IAutoMovieMotionHumanEnsemble.IMember;

    /*
     * Where it stands at the word, world metres.
     */
    start: IAutoMovieVector3;

    /*
     * The slot it takes.
     */
    slot: number;

    /*
     * That slot at the word.
     */
    end: IAutoMovieMotionHumanFormation.ISlot;

    /*
     * Its travel's speed, metres per second.
     */
    speed: number;
  }

  /*
   * Plan a manoeuvre: each member's part.
   * Parameter ensemble: The ensemble, member `i` standing in slot `i` of `from`.
   * Parameter manoeuvre: The manoeuvre.
   * Returns: The parts, by member index.
   * When the target holds too few slots, a deployment's
   * column has more blocks than its line, a wheel's target is not its
   * formation turned about the pivot, or two ways cross under a rule that
   * does not steer, naming both members, the instant and the distance.
   */
  export function plan(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    manoeuvre: IAutoMovieMotionHumanManoeuvre,
  ): IAutoMovieMotionHumanManoeuvre.IPart[] {
    const rule: IAutoMovieMotionHumanManoeuvre.IRule =
      typeof manoeuvre.rule === "string"
        ? HUMAN_MANOEUVRES[manoeuvre.rule]
        : manoeuvre.rule;
    const members: readonly IAutoMovieMotionHumanEnsemble.IMember[] =
      ensemble.members;
    const at: number = manoeuvre.time;
    if (
      (rule.path === "oblique" || rule.path === "flank") &&
      manoeuvre.from.blocks.length > manoeuvre.to.blocks.length
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${ensemble.input.id}.manoeuvre`,
        value: manoeuvre.from.blocks.length,
        feasible: {
          kind: "range",
          minimum: 1,
          maximum: manoeuvre.to.blocks.length,
          unit: "blocks",
        },
        reason: `a deployment takes column block k to line block k, and the column has ${manoeuvre.from.blocks.length} blocks for the line's ${manoeuvre.to.blocks.length}`,
        fix: "give the line a block for every block of the column",
      });

    // Where each member stands, and the slot it takes.
    const column: HumanFormation.IPrepared = HumanFormation.prepare(
      manoeuvre.from,
    );
    const line: HumanFormation.IPrepared = HumanFormation.prepare(manoeuvre.to);
    const starts: IAutoMovieVector3[] = members.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieVector3 =>
        column.slot(m.index)(at).at,
    );
    const slots: number[] = line.assign(starts, rule.assign)(at);
    const ends: IAutoMovieMotionHumanFormation.ISlot[] = slots.map(
      (s: number): IAutoMovieMotionHumanFormation.ISlot => line.slot(s)(at),
    );
    const speeds: number[] = travelSpeeds(members, manoeuvre);
    // One record per member: where it stands, the slot it takes and where that
    // lies, and its travel's speed.
    const walks: IWalk[] = members.map(
      (member: IAutoMovieMotionHumanEnsemble.IMember, i: number): IWalk => ({
        member,
        start: starts[i]!,
        slot: slots[i]!,
        end: ends[i]!,
        speed: speeds[i]!,
      }),
    );

    // Each way: a wheel's arcs with the stations that keep its line straight, steered, straight, or none.
    const wheel: IAutoMovieMotionHumanManoeuvreWheel.IWheel | null =
      rule.path === "arc"
        ? manoeuvreWheel(ensemble, manoeuvre, walks, column, line)
        : null;
    const flankHeading: number | undefined =
      rule.path === "flank" ? line.frame(at).heading : undefined;
    const ways: IAutoMovieVector3[][] =
      wheel !== null
        ? wheel.ways
        : rule.path === "steered"
          ? manoeuvreSteered(ensemble, manoeuvre, walks)
          : walks.map((walk: IWalk): IAutoMovieVector3[] =>
              rule.path === "inPlace"
                ? [walk.start]
                : flankHeading !== undefined
                  ? flanked(flankHeading, walk.start, walk.end.at)
                  : [walk.start, walk.end.at],
            );

    // Who steps off when: by block for the deployments, by rank in turn, or together.
    const walked: IWalked[] = walks.map(
      (walk: IWalk, i: number): IWalked => {
        const place: IAutoMovieMotionHumanFormation.ILocal =
          HumanFormation.local(manoeuvre.from, walk.member.index);
        return { ...walk, way: ways[i]!, block: place.block, rank: place.rank };
      },
    );
    function length(way: readonly IAutoMovieVector3[]): number {
      return way
        .slice(1)
        .reduce(
          (sum: number, p: IAutoMovieVector3, k: number): number =>
            sum + Math.hypot(p.x - way[k]!.x, p.z - way[k]!.z),
          0,
        );
    }
    // The longest way of each block, and the blocks in the order they step off.
    const blocks: number[] = walked.map((walk: IWalked): number => walk.block);
    const reach: number[] = [];
    for (const [i, b] of blocks.entries())
      reach[b] = Math.max(reach[b] ?? 0, length(walked[i]!.way));
    const turns: number[] = blocks
      .filter((b: number, i: number): boolean => blocks.indexOf(b) === i)
      .sort((a: number, b: number): number =>
        rule.order === "nearFirst"
          ? reach[a]! - reach[b]! || a - b
          : reach[b]! - reach[a]! || a - b,
      );

    // A unit keeps together: each member marches its straight way at the slowest member's pace, keeping its own place on it as a station, so the parallel ways of a block stay parallel whatever each body's own step.
    const pace: number = Math.min(...speeds);

    // What each member does on arrival, by its new rank.
    const parts: IAutoMovieMotionHumanManoeuvre.IPart[] = walked.map(
      (walk: IWalked, i: number): IAutoMovieMotionHumanManoeuvre.IPart => {
        const delay: number =
          rule.order === "together"
            ? 0
            : rule.order === "byRank"
              ? walk.rank * INTERVAL
              : turns.indexOf(walk.block) * INTERVAL;
        const station: IAutoMovieMotionHumanFormation.IStation | undefined =
          wheel !== null && wheel.stations !== null
            ? wheel.stations[i]!
            : (rule.path === "straight" ||
                  rule.path === "oblique" ||
                  rule.path === "flank") &&
                length(walk.way) > 1e-6
              ? {
                  formation: {
                    blocks: [ALONE],
                    frame: {
                      kind: "path",
                      via: walk.way,
                      start: at + delay,
                      speed: pace,
                    },
                  },
                  slot: 0,
                }
              : undefined;
        const place: IAutoMovieMotionHumanFormation.ILocal =
          HumanFormation.local(manoeuvre.to, walk.slot);
        const rear: boolean =
          place.rank === HumanFormation.rear(manoeuvre.to, place.block);
        const arrive: PlanPartsArrive =
          (place.rank === 0 ? rule.arrive?.front : undefined) ??
          (rear ? rule.arrive?.rear : undefined) ??
          rule.arrive?.all ??
          "stand";
        return {
          member: walk.member.index,
          slot: walk.slot,
          delay,
          via: walk.way,
          face: walk.end.heading,
          arrive,
          ...(station === undefined ? {} : { station }),
        };
      },
    );
    // A wheel's turn is rigid, so no two of its members come closer than they stand.
    if (rule.path !== "steered" && wheel === null)
      manoeuvreCrossings(ensemble, parts, speeds, at);
    return parts;
  }

  /*
   * Append a member's part to its chain: its travel synced to the word plus its
   * drill delay, then its arrival posture.
   * Parameter chain: The member's chain.
   * Parameter part: Its part.
   * Parameter manoeuvre: The manoeuvre.
   * Returns: The chain.
   */
  export function append<C extends AutoMovieMotionHumanChainCore>(
    chain: C,
    part: IAutoMovieMotionHumanManoeuvre.IPart,
    manoeuvre: IAutoMovieMotionHumanManoeuvre,
  ): C {
    const gait =
      manoeuvre.gait === "double"
        ? humanGaitDoubleTime
        : manoeuvre.gait === "walk"
          ? walk
          : manoeuvre.gait === "run"
            ? run
            : humanGaitMarch;
    const to: IAutoMovieVector3 = part.via[part.via.length - 1]!;
    const travelled: C = chain
      .play({
        name: gait.name,
        template: (
          context: IAutoMovieMotionHumanActionContext<IManoeuvreTravel>,
        ): IAutoMovieMotionHumanPrepared => {
          const plan: IAutoMovieMotionHumanActionPlan = gait.plan(context);
          const motion = planHumanAction(plan, context);
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "travel", length: motion.end, fixed: true, event: false },
            ],
          });
          const yields = plan.yields ?? gait.yields;
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases: { ...phases, events: () => [] },
            base: prepareHumanPlan(motion),
            parts: [],
            interrupts: gait.interrupts,
            ...(gait.family === undefined ? {} : { family: gait.family }),
            ...(yields === undefined ? {} : { yields }),
            ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
          });
        },
        params:
          part.station === undefined
            ? {
                to,
                ...(part.via.length > 2 ? { via: part.via.slice(1, -1) } : {}),
                face: part.face,
              }
            : { to, face: part.face, station: part.station },
      })
      .sync({
        ...manoeuvre.on,
        offset: (manoeuvre.on.offset ?? 0) + part.delay,
      });
    return part.arrive === "kneel"
      ? travelled.play({
          name: "kneel",
          template: AutoMovieMotionHumanEveryday.kneel,
          params: { rise: false },
        })
      : travelled;
  }
}

type IManoeuvreTravel = Pick<
  IAutoMovieMotionHumanWalkParams,
  "to" | "via" | "face" | "station"
>;

/*
 * A member's walk with its way, and the block and rank it stands in.
 */
interface IWalked extends HumanManoeuvre.IWalk {
  way: IAutoMovieVector3[];
  block: number;
  rank: number;
}

/*
 * The alternatives of `PlanPartsArrive`'s site.
 */
type PlanPartsArrive = "stand" | "kneel";

/*
 * A way by the flank: along the target line's front to the member's own file,
 * at the depth it stands at, then straight up into its place; the corner is
 * left out where either leg is empty. Files march to a flank and front on the
 * line, as the drill deploys a column ("the platoons of a column file
 * separately to a flank ... for the purposes of firing or deploying", each
 * division halting and fronting on the line: Rules and Regulations for the
 * Formations and Movements of the Militia of Lower-Canada, c. 1814, after
 * Dundas 1792).
 */
function flanked(
  heading: number,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3[] {
  // The target frame's lateral axis, its right: (-cos h, 0, sin h).
  const radians: number = (heading * Math.PI) / 180;
  const lx: number = -Math.cos(radians);
  const lz: number = Math.sin(radians);
  const across: number = (to.x - from.x) * lx + (to.z - from.z) * lz;
  const corner: IAutoMovieVector3 = {
    x: from.x + across * lx,
    y: 0,
    z: from.z + across * lz,
  };
  function empty(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return Math.hypot(a.x - b.x, a.z - b.z) < 1e-6;
  }
  return empty(from, corner) || empty(corner, to)
    ? [from, to]
    : [from, corner, to];
}

/*
 * The block of one member a stationed straight way is read on: its one slot
 * stands at the block's origin.
 */
const ALONE: IAutoMovieMotionHumanFormation.IBlock = {
  layout: {
    kind: "line",
    ranks: 1,
    files: 1,
    spacing: { lateral: 1, depth: 1 },
  },
  count: 1,
};
/*
 * The record of `ITravelSpeedsDrill`'s site.
 */
type ITravelSpeedsDrill = { cadence: number; step: number };

/*
 * Each member's speed in the manoeuvre's travel at its leg length, m/s: the
 * walk's or the run's Froude speed, or the drill's step times its cadence.
 */
function travelSpeeds(
  members: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  manoeuvre: IAutoMovieMotionHumanManoeuvre,
): number[] {
  return members.map((m: IAutoMovieMotionHumanEnsemble.IMember): number => {
    const l: number = m.body.measure.hipHeight;
    if (manoeuvre.gait === "walk")
      return Math.sqrt(
        WALK_FROUDE.normal * AutoMovieEngineGravity.STANDARD * l,
      );
    if (manoeuvre.gait === "run")
      return Math.sqrt(
        RUN_GAITS.run.froude * AutoMovieEngineGravity.STANDARD * l,
      );
    const drill: ITravelSpeedsDrill =
      manoeuvre.gait === "double" ? HUMAN_GAIT_DOUBLE : HUMAN_GAIT_MARCH;
    return (drill.step * drill.cadence) / 60;
  });
}
