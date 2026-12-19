import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreMath,
  AutoMovieCoreMotionCrowd,
  AutoMovieCoreMotionTrajectory,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingReforming,
  IAutoMovieResult,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";

import { create as humanFormationCreate } from "../../../ensemble/human-formation/create";
import type { IPrepared as IHumanFormationPrepared } from "../../../ensemble/human-formation/IPrepared";
import { SAMPLE as HUMAN_FORMATION_SAMPLE } from "../../../ensemble/human-formation/SAMPLE";
import { half as humanCrowdHalf } from "../../../gait-admission/human-crowd/half";
import { RUN_GAITS } from "../../../gait-admission/RUN_GAITS";
import { WALK_FROUDE } from "../../../gait-admission/WALK_FROUDE";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";

type Ways = IAutoMovieResult<
  ReadonlyMap<string, IAutoMovieMotionHumanFormationTrajectory>,
  IAutoMovieMotionError,
  null
>;

type Sample = IAutoMovieMotionHumanFormation.ISample;

/**
 * Plan performers who go from their places in one formation to their slots in
 * another, as the reforming spacing declares them.
 *
 * Each member sets out from where it stands, in the order of the first
 * formation's slots. It takes its new slot in member order or by the least
 * total distance (Kuhn 1955, the formation's `assign`). It goes there by the
 * rule's way and steps off at the rule's turn after the word.
 *
 * - `straight`: a direct leg.
 * - `oblique`: a diagonal leg, then the rest along one axis of the new
 *   formation.
 * - `flank`: along the new front to the member's file, then up into place.
 * - `inPlace`: a turn only.
 * - `arc`: a rigid turn about the pivot flank of the front rank, in which the
 *   outward member takes the wheel's longer step, then a direct leg for
 *   whatever the turn leaves.
 * - `steered`: one pass of `AutoMovieCoreMotionCrowd.steer` round the others,
 *   in `room` times the longest straight way's walking time.
 *
 * A block on a straight, oblique or flank way keeps together: it arrives when
 * its slowest member would, so each member's speed is its own way's length
 * over that time. Blocks that step off in turn go `interval` seconds apart,
 * the farthest or nearest first. Ranks that step off in turn go the front rank
 * first.
 *
 * The gait sets the speed:
 * - `march` is quick time, 108 paces of 30 inches a minute (Dundas 1792,
 *   Rules and Regulations for the Formations, Field-Exercise and Movements of
 *   His Majesty's Forces).
 * - `double` is 180 steps of 30 inches a minute (US Army FM 3-21.5, Drill and
 *   Ceremonies).
 * - `walk` and `run` take the member's own speed at the normal walking and the
 *   running Froude number at its hip height.
 *
 * A turn in place takes two counts of the gait, one count being one 30-inch
 * pace at its speed. Two members whose ways come nearer than their shoulder
 * half breadths at once are refused with the time and the place.
 *
 * @param spacing The members, the two formations, the rule and the gait.
 * @param performer The performer a subject names, if any.
 * @returns Each member's way as a trajectory frame by subject, or the
 *   findings.
 */
export function planReformingGroup(
  spacing: IAutoMovieMotionSpacingReforming,
  performer: (subject: string) => IAutoMovieMotionHumanPerformer | undefined,
): Ways {
  const members: IAutoMovieMotionHumanPerformer[] = [];
  for (const { subject } of spacing.members) {
    const found: IAutoMovieMotionHumanPerformer | undefined = performer(subject);
    if (found === undefined || members.includes(found))
      return refuseHumanMotion({
        kind: "participant",
        performer: subject,
        axis: "group.spacing.members",
        value: subject,
        reason:
          found === undefined
            ? `the group names ${subject}, who is not a performer of this performance`
            : `the group names ${subject} twice`,
        fix: "name each performer of the group once",
      });
    members.push(found);
  }
  const from: ReturnType<typeof formation> = formation(spacing.from, "from", members.length);
  if (!from.success) return from;
  const to: ReturnType<typeof formation> = formation(spacing.to, "to", members.length);
  if (!to.success) return to;
  const start: number = spacing.start;
  const origins: readonly IAutoMovieVector3[] = members.map(
    ({ at }: IAutoMovieMotionHumanPerformer): IAutoMovieVector3 => ({ x: at.x, y: at.y, z: at.z }),
  );
  const assigned: ReturnType<IHumanFormationPrepared["assign"]> = to.value.assign(
    origins,
    spacing.rule.assign,
  );
  if (!assigned.success) return assigned;
  const slots: readonly number[] = assigned.value(start);
  const olds: IAutoMovieMotionHumanFormation.ISlot[] = [];
  const news: IAutoMovieMotionHumanFormation.ISlot[] = [];
  for (const [i] of members.entries()) {
    const old: ReturnType<IHumanFormationPrepared["slot"]> = from.value.slot(i);
    if (!old.success) return old;
    olds.push(old.value(start));
    const next: ReturnType<IHumanFormationPrepared["slot"]> = to.value.slot(slots[i]!);
    if (!next.success) return next;
    news.push(next.value(start));
  }
  const speeds: readonly number[] = members.map(
    (member: IAutoMovieMotionHumanPerformer): number => gaitSpeed(spacing.gait, member),
  );
  const straight: readonly number[] = members.map(
    (_: IAutoMovieMotionHumanPerformer, i: number): number => floor(origins[i]!, news[i]!.at),
  );
  const delays: readonly number[] = departures(spacing, olds, straight);
  const turnTime: (speed: number) => number = (speed: number): number => (2 * PACE) / speed;

  const legs: Sample[][] = [];
  const path: IAutoMovieMotionSpacingReforming["rule"]["path"] = spacing.rule.path;
  if (path === "steered") {
    const steered: ReturnType<typeof steer> = steer(spacing, members, origins, news, speeds, straight, delays);
    if (!steered.success) return steered;
    legs.push(...steered.value);
  } else if (path === "arc") {
    const pivot: IAutoMovieVector3 = pivotOf(spacing.wheel.pivot, olds, from.value.frame(start).heading);
    const turn: number = AutoMovieCoreMath.wrapDegrees(
      to.value.frame(start).heading - from.value.frame(start).heading,
    );
    const radius: number = Math.max(
      ...origins.map((at: IAutoMovieVector3): number => floor(at, pivot)),
    );
    // The wheel turns rigidly: its outward member takes the longer step at the
    // slowest member's speed, and every other member goes as far as its radius.
    const outward: number = Math.min(...speeds) * (spacing.wheel.outward / spacing.wheel.ordinary);
    const length: number = radius > AutoMovieCoreFilmTolerance.SITE
      ? (Math.abs(turn) * Math.PI / 180) * radius / outward
      : turnTime(Math.min(...speeds));
    for (const [i, at] of origins.entries()) {
      const depart: number = start + delays[i]!;
      const samples: Sample[] = [{ time: start, ...at, heading: olds[i]!.heading }];
      const count: number = Math.max(1, Math.ceil(length / HUMAN_FORMATION_SAMPLE - 1e-9));
      for (let k: number = depart > start ? 0 : 1; k <= count; ++k) {
        const u: number = k / count;
        const placed: IAutoMovieVector3 = turnAbout(pivot, at, turn * u);
        samples.push({ time: depart + length * u, ...placed, heading: olds[i]!.heading + turn * u });
      }
      const turned: Sample = samples.at(-1)!;
      legs.push(advance(samples, [turned, { time: 0, ...news[i]!.at }], speeds[i]!));
    }
  } else {
    const ways: IAutoMovieVector3[][] = origins.map(
      (at: IAutoMovieVector3, i: number): IAutoMovieVector3[] =>
        corners(path, at, news[i]!.at, to.value.frame(start).heading),
    );
    const lengths: readonly number[] = ways.map(measure);
    // Each block arrives when its slowest member would.
    const blockTime: Map<number, number> = new Map();
    for (const [i, slot] of olds.entries())
      blockTime.set(slot.block, Math.max(blockTime.get(slot.block) ?? 0, lengths[i]! / speeds[i]!));
    for (const [i, way] of ways.entries()) {
      const depart: number = start + delays[i]!;
      const travel: number = blockTime.get(olds[i]!.block)!;
      const samples: Sample[] = [{ time: start, ...origins[i]! }];
      if (lengths[i]! > AutoMovieCoreFilmTolerance.SITE) {
        let gone: number = 0;
        if (depart > start) samples.push({ time: depart, ...way[0]! });
        for (const [k, corner] of way.entries()) {
          if (k === 0) continue;
          gone += floor(way[k - 1]!, corner);
          samples.push({ time: depart + travel * (gone / lengths[i]!), ...corner });
        }
      }
      legs.push(samples);
    }
  }

  // Face the new slot on arrival, and keep it while the new formation moves.
  const result: Map<string, IAutoMovieMotionHumanFormationTrajectory> = new Map();
  const finished: Sample[][] = [];
  for (const [i, member] of members.entries()) {
    const samples: Sample[] = legs[i]!;
    const last: Sample = samples.at(-1)!;
    const faced: number = news[i]!.heading;
    const facing: number = last.heading ?? travelHeading(samples) ?? olds[i]!.heading;
    const turn: number = AutoMovieCoreMath.wrapDegrees(faced - facing);
    if (Math.abs(turn) > AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE || samples.length < 2) {
      samples[samples.length - 1] = { ...last, heading: facing };
      samples.push({ time: last.time + turnTime(speeds[i]!), x: last.x, y: last.y, z: last.z, heading: facing + turn });
    }
    const arrived: number = samples.at(-1)!.time;
    if (to.value.end !== null && to.value.end > arrived) {
      const kept: ReturnType<ReturnType<IHumanFormationPrepared["path"]>> =
        to.value.path(slots[i]!)(arrived, to.value.end);
      if (!kept.success) return kept;
      samples.push(...kept.value.slice(1));
    }
    finished.push(samples);
    result.set(member.subject, { kind: "trajectory", samples });
  }
  const crossing: ReturnType<typeof cross> = cross(members, finished);
  return crossing ?? { success: true, value: result };
}

/** One pace of a drill step, 30 inches, metres. */
const PACE: number = 0.762;

/** A formation prepared, with one slot for each member. */
function formation(
  value: IAutoMovieMotionHumanFormation,
  axis: "from" | "to",
  count: number,
): IAutoMovieResult<IHumanFormationPrepared, IAutoMovieMotionError, null> {
  const prepared: ReturnType<typeof humanFormationCreate> = humanFormationCreate(value);
  if (!prepared.success) return { ...prepared, value: null };
  const slots: number = value.blocks.reduce((sum: number, { count }) => sum + count, 0);
  return slots === count
    ? { success: true, value: prepared.value }
    : refuseHumanMotion({
        kind: "parameter",
        axis: `group.spacing.${axis}.blocks`,
        value: slots,
        feasible: { kind: "range", minimum: count, maximum: count, unit: "members" },
        reason: `the ${axis} formation holds ${slots} slots for ${count} members`,
        fix: "give each formation one slot for each member",
      });
}

/** A member's travel speed at the gait, metres per second. */
function gaitSpeed(
  gait: IAutoMovieMotionSpacingReforming["gait"],
  member: IAutoMovieMotionHumanPerformer,
): number {
  switch (gait) {
    case "march":
      return (108 * PACE) / 60;
    case "double":
      return (180 * PACE) / 60;
    case "walk":
    case "run":
      return Math.sqrt(
        (gait === "walk" ? WALK_FROUDE.normal : RUN_GAITS.run.froude) *
          AutoMovieCoreGravity.STANDARD *
          member.body.measure.hipHeight,
      );
  }
}

/** Each member's seconds after the word before it steps off. */
function departures(
  spacing: IAutoMovieMotionSpacingReforming,
  olds: readonly IAutoMovieMotionHumanFormation.ISlot[],
  straight: readonly number[],
): number[] {
  switch (spacing.rule.order) {
    case "together":
      return olds.map((): number => 0);
    case "byRank":
      return olds.map(({ rank }): number => rank * spacing.interval);
    case "farFirst":
    case "nearFirst": {
      const sums: Map<number, { total: number; count: number }> = new Map();
      for (const [i, { block }] of olds.entries()) {
        const sum = sums.get(block) ?? { total: 0, count: 0 };
        sums.set(block, { total: sum.total + straight[i]!, count: sum.count + 1 });
      }
      const sign: number = spacing.rule.order === "farFirst" ? -1 : 1;
      const turns: number[] = [...sums.entries()]
        .sort(([a, x], [b, y]) => sign * (x.total / x.count - y.total / y.count) || a - b)
        .map(([block]): number => block);
      return olds.map(({ block }): number => turns.indexOf(block) * spacing.interval);
    }
  }
}

/** The floor corners of a straight, oblique, flank or in-place way. */
function corners(
  path: Exclude<IAutoMovieMotionSpacingReforming["rule"]["path"], "arc" | "steered">,
  at: IAutoMovieVector3,
  goal: IAutoMovieVector3,
  heading: number,
): IAutoMovieVector3[] {
  if (path === "inPlace") return [at];
  if (path === "straight") return [at, goal];
  // The new formation's lateral (its right) and depth (its rear) axes.
  const radians: number = (heading * Math.PI) / 180;
  const lateral: IAutoMovieVector3 = { x: -Math.cos(radians), y: 0, z: Math.sin(radians) };
  const depth: IAutoMovieVector3 = { x: -Math.sin(radians), y: 0, z: -Math.cos(radians) };
  const dx: number = goal.x - at.x;
  const dz: number = goal.z - at.z;
  const across: number = dx * lateral.x + dz * lateral.z;
  const back: number = dx * depth.x + dz * depth.z;
  const move = (a: number, b: number): IAutoMovieVector3 => ({
    x: at.x + a * lateral.x + b * depth.x,
    y: at.y,
    z: at.z + a * lateral.z + b * depth.z,
  });
  if (path === "flank") return [at, move(across, 0), goal];
  const diagonal: number = Math.min(Math.abs(across), Math.abs(back));
  return [at, move(Math.sign(across) * diagonal, Math.sign(back) * diagonal), goal];
}

/** The floor length of a way through its corners. */
function measure(way: readonly IAutoMovieVector3[]): number {
  let length: number = 0;
  for (let k: number = 1; k < way.length; ++k) length += floor(way[k - 1]!, way[k]!);
  return length;
}

/** Floor distance between two points. */
function floor(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** The pivot flank of the front rank, or its centre, on the floor. */
function pivotOf(
  pivot: IAutoMovieMotionSpacingReforming.IWheel["pivot"],
  olds: readonly IAutoMovieMotionHumanFormation.ISlot[],
  heading: number,
): IAutoMovieVector3 {
  const front: readonly IAutoMovieMotionHumanFormation.ISlot[] = olds.filter(
    ({ rank }): boolean => rank === 0,
  );
  const radians: number = (heading * Math.PI) / 180;
  // Along the formation's right.
  const right = ({ at }: IAutoMovieMotionHumanFormation.ISlot): number =>
    -at.x * Math.cos(radians) + at.z * Math.sin(radians);
  if (pivot === "centre") {
    const sum = front.reduce(
      (acc: IAutoMovieVector3, { at }): IAutoMovieVector3 => ({ x: acc.x + at.x, y: acc.y + at.y, z: acc.z + at.z }),
      { x: 0, y: 0, z: 0 },
    );
    return { x: sum.x / front.length, y: sum.y / front.length, z: sum.z / front.length };
  }
  const sorted: IAutoMovieMotionHumanFormation.ISlot[] = [...front].sort(
    (a, b): number => right(a) - right(b),
  );
  return (pivot === "left" ? sorted[0]! : sorted.at(-1)!).at;
}

/** A floor point turned about a pivot by degrees about +Y. */
function turnAbout(pivot: IAutoMovieVector3, at: IAutoMovieVector3, degrees: number): IAutoMovieVector3 {
  const radians: number = (degrees * Math.PI) / 180;
  const x: number = at.x - pivot.x;
  const z: number = at.z - pivot.z;
  return {
    x: pivot.x + x * Math.cos(radians) + z * Math.sin(radians),
    y: at.y,
    z: pivot.z - x * Math.sin(radians) + z * Math.cos(radians),
  };
}

/** Samples followed by a direct leg from the last to a goal at a speed. */
function advance(samples: Sample[], [from, goal]: readonly [Sample, Sample], speed: number): Sample[] {
  const length: number = floor(from, goal);
  if (length > AutoMovieCoreFilmTolerance.SITE)
    samples.push({ time: from.time + length / speed, x: goal.x, y: goal.y, z: goal.z });
  return samples;
}

/** The heading of a way's last move, degrees; none when it never moved. */
function travelHeading(samples: readonly Sample[]): number | undefined {
  for (let k: number = samples.length - 1; k > 0; --k) {
    const dx: number = samples[k]!.x - samples[k - 1]!.x;
    const dz: number = samples[k]!.z - samples[k - 1]!.z;
    if (Math.hypot(dx, dz) > AutoMovieCoreFilmTolerance.SITE)
      return (Math.atan2(dx, dz) * 180) / Math.PI;
  }
  return undefined;
}

/** Ways steered round one another by one crowd pass. */
function steer(
  spacing: IAutoMovieMotionSpacingReforming,
  members: readonly IAutoMovieMotionHumanPerformer[],
  origins: readonly IAutoMovieVector3[],
  news: readonly IAutoMovieMotionHumanFormation.ISlot[],
  speeds: readonly number[],
  straight: readonly number[],
  delays: readonly number[],
): IAutoMovieResult<Sample[][], IAutoMovieMotionError, null> {
  const longest: number = Math.max(
    ...straight.map((length: number, i: number): number => steeredWalk(length, speeds[i]!)),
  );
  const end: number = spacing.start + Math.max(...delays) + spacing.room * Math.max(longest, HUMAN_FORMATION_SAMPLE);
  const step: number = AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
  const pass: IAutoMovieSteerCrowd.IResult = AutoMovieCoreMotionCrowd.steer({
    agents: members.map((member: IAutoMovieMotionHumanPerformer, i: number) => ({
      at: origins[i]!,
      goal: [news[i]!.at],
      radius: humanCrowdHalf(member),
      speed: speeds[i]!,
      start: spacing.start + delays[i]!,
    })),
    start: spacing.start,
    end,
    step,
  });
  if (pass.contacts.length !== 0)
    return {
      success: false,
      value: null,
      errors: pass.contacts.map((contact) =>
        toHumanMotionError(
          {
            kind: "participant",
            performer: members[contact.agent]!.subject,
            axis: "group.spacing",
            value: contact.other.kind === "agent" ? members[contact.other.index]!.subject : contact.other.index,
            reason: `${members[contact.agent]!.subject} overlaps another by ${(contact.depth * 1000).toFixed(0)} mm from ${contact.time.toFixed(3)} s on the way to the new formation`,
            fix: "give the members more room, or re-form them by another way",
          },
          contact.time,
          pass.trajectories[contact.agent]!.at(contact.time).position,
        ),
      ),
    };
  const short: number = members.findIndex(
    (_: IAutoMovieMotionHumanPerformer, i: number): boolean =>
      floor(pass.trajectories[i]!.at(end).position, news[i]!.at) > AutoMovieCoreFilmTolerance.SITE,
  );
  if (short !== -1)
    return refuseHumanMotion(
      {
        kind: "participant",
        performer: members[short]!.subject,
        axis: "group.spacing.room",
        value: spacing.room,
        reason: `${members[short]!.subject} is still ${(floor(pass.trajectories[short]!.at(end).position, news[short]!.at) * 1000).toFixed(0)} mm from its new slot at ${end.toFixed(3)} s, the end of the room the steered re-form is given`,
        fix: "give the steered re-form more room, or re-form the members by another way",
      },
      end,
      pass.trajectories[short]!.at(end).position,
    );
  const times: number[] = [];
  for (let k: number = 0; spacing.start + k * step < end; ++k) times.push(spacing.start + k * step);
  times.push(end);
  return {
    success: true,
    value: members.map((_: IAutoMovieMotionHumanPerformer, i: number): Sample[] => {
      const samples: Sample[] = times.map((time: number): Sample => {
        const { x, z }: IAutoMovieVector3 = pass.trajectories[i]!.at(time).position;
        return { time, x, y: origins[i]!.y, z };
      });
      // The approach is critically damped and does not pass the slot, so the
      // way ends at its first sample within the film's tolerance of the slot.
      const arrived: number = samples.findIndex(
        (sample: Sample, k: number): boolean => k > 0 && floor(sample, news[i]!.at) <= AutoMovieCoreFilmTolerance.SITE,
      );
      return samples.slice(0, arrived + 1);
    }),
  };
}

/**
 * Seconds the steering law takes a lone agent from rest to within the film's
 * site tolerance of a goal `distance` away, at a desired `speed`: the closed
 * form of `AutoMovieCoreMotionCrowd.steer`'s driving term (Helbing and Molnar
 * 1995), relaxing toward the desired speed with time constant `RELAXATION`
 * and, within `ARRIVAL` seconds of desired travel from the goal, toward a
 * desired speed falling linearly to rest. There `ARRIVAL` is four relaxation
 * times, so the approach is critically damped,
 * `d(t) = (d0 + (2 d0 / A + d0') t) exp(-2 t / A)`.
 */
function steeredWalk(distance: number, speed: number): number {
  const tau: number = AutoMovieCoreMotionCrowd.RELAXATION;
  const band: number = AutoMovieCoreMotionCrowd.ARRIVAL;
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;
  if (distance <= tolerance) return 0;
  // Relax from rest toward the desired speed until the band.
  const cruise: number = distance - speed * band;
  let entry: number = 0;
  if (cruise > 0) {
    entry = cruise / speed + tau;
    for (let k: number = 0; k < 32; ++k) {
      const lag: number = Math.exp(-entry / tau);
      const step: number = (speed * (entry - tau * (1 - lag)) - cruise) / (speed * (1 - lag));
      entry -= step;
      if (Math.abs(step) <= 1e-12) break;
    }
  }
  const d0: number = Math.min(distance, speed * band);
  const v0: number = cruise > 0 ? speed * (1 - Math.exp(-entry / tau)) : 0;
  // Within the band: d(t) = (d0 + c t) e^{-2t/A}, c = 2 d0 / A - v0 > 0.
  const c: number = (2 * d0) / band - v0;
  let t: number = band;
  for (let k: number = 0; k < 64; ++k) {
    const f: number = Math.log(d0 + c * t) - (2 * t) / band - Math.log(tolerance);
    const step: number = f / (c / (d0 + c * t) - 2 / band);
    t -= step;
    if (Math.abs(step) <= 1e-12) break;
  }
  return entry + t;
}

/**
 * The first moment two members' ways come nearer than their shoulder half
 * breadths, refused; none when every pair keeps clear. Ways are linear
 * between their samples, so each common span's nearest approach is closed
 * form.
 */
function cross(
  members: readonly IAutoMovieMotionHumanPerformer[],
  ways: readonly Sample[][],
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
  const at = (way: readonly Sample[], t: number): { x: number; z: number } => {
    if (t <= way[0]!.time) return way[0]!;
    for (let k: number = 1; k < way.length; ++k)
      if (t <= way[k]!.time) {
        const a: Sample = way[k - 1]!;
        const b: Sample = way[k]!;
        const u: number = b.time > a.time ? (t - a.time) / (b.time - a.time) : 1;
        return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
      }
    return way.at(-1)!;
  };
  for (let i: number = 0; i < ways.length; ++i)
    for (let j: number = i + 1; j < ways.length; ++j) {
      const clear: number = humanCrowdHalf(members[i]!) + humanCrowdHalf(members[j]!);
      const knots: number[] = [...new Set([...ways[i]!, ...ways[j]!].map(({ time }) => time))].sort(
        (a: number, b: number): number => a - b,
      );
      for (let k: number = 1; k < knots.length; ++k) {
        const [t0, t1] = [knots[k - 1]!, knots[k]!];
        const a0 = at(ways[i]!, t0), a1 = at(ways[i]!, t1);
        const b0 = at(ways[j]!, t0), b1 = at(ways[j]!, t1);
        const px: number = a0.x - b0.x, pz: number = a0.z - b0.z;
        const vx: number = a1.x - b1.x - px, vz: number = a1.z - b1.z - pz;
        const vv: number = vx * vx + vz * vz;
        const u: number = vv === 0 ? 0 : Math.min(1, Math.max(0, -(px * vx + pz * vz) / vv));
        const gap: number = Math.hypot(px + vx * u, pz + vz * u);
        if (gap < clear - AutoMovieCoreFilmTolerance.REFINEMENT) {
          const time: number = t0 + (t1 - t0) * u;
          const place = at(ways[i]!, time);
          return refuseHumanMotion(
            {
              kind: "participant",
              performer: members[i]!.subject,
              axis: "group.spacing.rule.path",
              value: members[j]!.subject,
              reason: `${members[i]!.subject} and ${members[j]!.subject} come within ${(gap * 1000).toFixed(0)} mm of one another at ${time.toFixed(3)} s on their ways to the new formation, nearer than their ${(clear * 1000).toFixed(0)} mm shoulder breadths`,
              fix: "steer the members round one another, step them off in turn, or give them another way",
            },
            time,
            { x: place.x, y: ways[i]![0]!.y, z: place.z },
          );
        }
      }
    }
  return undefined;
}
