import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStep,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { AutoMovieMotionHumanLeg } from "./AutoMovieMotionHumanLeg";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";

/*
 * The primitives of fighting-stance steps (`AutoMovieMotionHumanStep.shuffle`).
 *
 * Every step moves the stance rigidly, closed form: each foot's place is
 * turned about the pivot's ball (or the middle of the two ankles) by the turn
 * and moved by the travel; on a last step that changes lead, each foot lands
 * on the mirror, across the facing through the stance's middle, of the other
 * foot's place instead. A swinging foot rides `AutoMovieMotionHumanLeg.arc`
 * from its place to the next on minimum-jerk progress over its window
 * (Flash and Hogan 1985), lifted by the clearance when it steps and not at
 * all when it is dragged; a pivot foot turns about its ball on the floor. The
 * root follows the mean of the two ankles' displacement and turns its heading
 * with the stance. Each foot holds its last place to the end of the act, so
 * the base never takes it back.
 */
export function motionHumanShuffle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  clearance: number,
): motionHumanShuffle.IResult {
  const phases: IAutoMovieMotionHumanPhases<Instant> = props.phases;
  const travel: IAutoMovieVector3 = { x: props.travel.x, y: 0, z: props.travel.z };
  const turn: number = props.turn ?? 0;
  const count: number = props.count ?? 1;
  if (!(Number.isInteger(count) && count >= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "", whole: true },
      reason: `${count} is not a whole number of steps`,
      fix: "give a whole number of steps of at least 1",
    });
  const entry: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    context.entry.feet;
  const facing: IAutoMovieVector3 = heading(context.entry.posture.yaw);
  const entryLead: AutoMovieHumanSide =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(entry.right.ankle, entry.left.ankle),
      facing,
    ) > 0
      ? "right"
      : "left";
  const swap: boolean = props.lead !== undefined && props.lead !== entryLead;
  const moving: boolean = AutoMovieEngineVector3.length(travel) > 0;
  // A foot an interrupted step left in the air lands first, at the height
  // the other foot bears at (the floor under both).
  const airborne: AutoMovieHumanSide | undefined = (
    ["left", "right"] as const
  ).find((side: AutoMovieHumanSide): boolean => !context.entry.feet[side].planted);
  if (!moving && turn === 0 && !swap && airborne === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "travel",
      value: props.travel,
      reason: "the step neither travels, turns, changes lead nor lands a foot",
      fix: "give a horizontal travel in metres, a turn or a new lead, or leave the feet to the base",
    });
  if (props.free === true && props.pivot === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "free",
      value: true,
      reason: "only a step that turns on a pivot foot can leave the other foot free",
      fix: "name the pivot foot, or let the step move both feet",
    });
  if (props.pivot !== undefined && (moving || swap))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "pivot",
      value: props.pivot,
      reason: "a pivot foot turns in place, so its stance cannot travel or change lead",
      fix: "drop the pivot, or give no travel and keep the lead",
    });
  // The foot that moves first: the foot that is not the pivot; an airborne
  // entry foot, which lands first; the old rear foot of a lead change; else
  // the foot farther along the travel.
  if (props.first !== undefined && props.first === props.pivot)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "first",
      value: props.first,
      reason: "the pivot foot turns in place, so it cannot step first",
      fix: "step first with the foot that is not the pivot",
    });
  const first: AutoMovieHumanSide =
    props.first ??
    (props.pivot === undefined ? undefined : other(props.pivot)) ??
    airborne ??
    (swap
      ? other(entryLead)
      : AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(entry.right.ankle, entry.left.ankle),
            moving ? travel : facing,
          ) > 0
        ? "right"
        : "left");
  const second: AutoMovieHumanSide = other(first);

  // The first repetition's windows, in seconds.
  const lift: number = phases.at(props.from);
  const land: number = phases.at(props.to);
  ordered("to", props.to, lift, land);
  const follow: IAutoMovieMotionHumanStep.IFollow<Instant> | undefined =
    props.follow;
  const trail: readonly [number, number] | undefined =
    follow === undefined
      ? undefined
      : [phases.at(follow.from), phases.at(follow.to)];
  if (follow !== undefined && trail !== undefined) {
    ordered("follow.to", follow.to, trail[0], trail[1]);
    const earliest: number = follow.type === "step" ? land : lift;
    if (trail[0] < earliest - 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow.from",
        value: follow.from,
        feasible: { kind: "range", minimum: earliest, maximum: null, unit: "s" },
        reason:
          follow.type === "step"
            ? `the trailing foot would lift at ${trail[0]} s, before the first lands at ${land} s`
            : `the trailing foot would slide at ${trail[0]} s, before the first lifts at ${lift} s`,
        fix:
          follow.type === "step"
            ? "lift the trailing foot once the first has landed, or drag it"
            : "start the drag once the first foot has lifted",
      });
  }
  const span: number = Math.max(land, trail?.[1] ?? land) - lift;
  const duration: number = phases.duration;
  if (lift + count * span > duration + 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      feasible: {
        kind: "range",
        minimum: 1,
        maximum: Math.max(1, Math.floor((duration - lift) / span + 1e-9)),
        unit: "",
        whole: true,
      },
      reason: `${count} steps of ${span} s from ${lift} s outlast the ${duration} s phases`,
      fix: "take fewer steps, or lengthen the phases",
    });

  // Each foot's places, entry first, and its window in every repetition.
  const places: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement[]> = {
    left: [entry.left],
    right: [entry.right],
  };
  // Each step's turning centre; a foot of a turning step that keeps the lead
  // circles it on its way.
  const centres: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < count; ++k) {
    const left: IAutoMovieMotionHumanFoot.IPlacement = places.left[k]!;
    const right: IAutoMovieMotionHumanFoot.IPlacement = places.right[k]!;
    const centre: IAutoMovieVector3 =
      props.pivot === undefined
        ? AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(left.ankle, right.ankle), 0.5)
        : prepareHumanFootPoint(context.body, props.pivot, "ball")(props.pivot === "left" ? left : right);
    centres.push(centre);
    const mirrored: boolean = swap && k === count - 1;
    const facingK: IAutoMovieVector3 = heading(context.entry.posture.yaw + turn * k);
    for (const side of ["left", "right"] as const) {
      const from: IAutoMovieMotionHumanFoot.IPlacement = mirrored
        ? mirror(side === "left" ? right : left, centre, facingK)
        : side === "left"
          ? left
          : right;
      places[side].push(
        side === props.pivot
          ? HumanFoot.pivot(
              context.body,
              side,
              { type: "socket", socket: "ball" },
              centre,
              HumanFoot.heading(from.rotation) + turn,
              HumanFoot.pitch(from.rotation),
            )
          : turned(from, centre, turn, travel),
      );
    }
    // The first step sets an airborne entry foot down at the bearing foot's
    // height.
    if (k === 0 && airborne !== undefined && context.entry.feet[other(airborne)].planted) {
      const landed: IAutoMovieMotionHumanFoot.IPlacement = places[airborne][1]!;
      places[airborne][1] = {
        ankle: { ...landed.ankle, y: entry[other(airborne)].ankle.y },
        rotation: landed.rotation,
      };
    }
  }
  function windowOf(side: AutoMovieHumanSide, k: number): readonly [number, number] | undefined {
    const shift: number = k * span;
    if (side === props.pivot) return [lift + shift, lift + shift + span];
    if (side === first) return [lift + shift, land + shift];
    return trail === undefined ? undefined : [trail[0] + shift, trail[1] + shift];
  }
  // A foot's place at a second: held between windows, on its arc within one.
  function place(side: AutoMovieHumanSide): (seconds: number) => IAutoMovieMotionHumanFoot.IPlacement {
    const rise: number =
      side === props.pivot ||
      (side === second && follow?.type === "drag")
        ? 0
        : clearance;
    const arcs: ((progress: number) => IAutoMovieMotionHumanFoot.IPlacement)[] =
      Array.from({ length: count }, (_: unknown, k: number) =>
        side === props.pivot
          ? (progress: number): IAutoMovieMotionHumanFoot.IPlacement =>
              HumanFoot.pivot(
                context.body,
                side,
                { type: "socket", socket: "ball" },
                prepareHumanFootPoint(context.body, side, "ball")(places[side][k]!),
                HumanFoot.heading(places[side][k]!.rotation) + turn * progress,
                HumanFoot.pitch(places[side][k]!.rotation),
              )
          : turn !== 0 && !(swap && k === count - 1)
            ? (progress: number): IAutoMovieMotionHumanFoot.IPlacement => {
                const s: number = Math.min(1, Math.max(0, progress));
                const at: IAutoMovieMotionHumanFoot.IPlacement = turned(
                  places[side][k]!,
                  centres[k]!,
                  turn * s,
                  AutoMovieEngineVector3.scale(travel, s),
                );
                // The drop of a landing airborne foot, spread over the arc.
                const drop: number = places[side][k + 1]!.ankle.y - places[side][k]!.ankle.y;
                return {
                  ankle: { ...at.ankle, y: at.ankle.y + drop * s + 4 * rise * s * (1 - s) },
                  rotation: at.rotation,
                };
              }
            : AutoMovieMotionHumanLeg.prepareArc(places[side][k]!, places[side][k + 1]!, rise),
      );
    return (seconds: number): IAutoMovieMotionHumanFoot.IPlacement => {
      for (let k: number = 0; k < count; ++k) {
        const w: readonly [number, number] | undefined = windowOf(side, k);
        if (w === undefined) return places[side][0]!;
        if (seconds < w[0]) return places[side][k]!;
        if (seconds <= w[1]) return arcs[k]!(progress(w, seconds));
      }
      return places[side][count]!;
    };
  }
  const placed: Record<AutoMovieHumanSide, (seconds: number) => IAutoMovieMotionHumanFoot.IPlacement> = {
    left: place("left"),
    right: place("right"),
  };
  // Whether a foot bears on the floor: outside its swings, and through a
  // pivot.
  function bearing(side: AutoMovieHumanSide, seconds: number): boolean {
    if (side === props.pivot) return true;
    for (let k: number = 0; k < count; ++k) {
      const w: readonly [number, number] | undefined = windowOf(side, k);
      if (w === undefined) return true;
      if (seconds > w[0] && seconds < w[1]) return false;
    }
    return true;
  }
  // A free foot is another part's: neither written nor planted here.
  const free: AutoMovieHumanSide | undefined =
    props.free === true && props.pivot !== undefined ? other(props.pivot) : undefined;
  function leg(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive[] {
    if (side === free || windowOf(side, 0) === undefined) return [];
    const primitive: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanLeg.place({
      body: context.body,
      side,
      from: lift,
      to: duration,
      placement: (
        _: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanFoot.IPlacement => placed[side](seconds),
      planted: (seconds: number): boolean => bearing(side, seconds),
    });
    return [{ ...primitive, reads: ["root", `${side}Leg`] }];
  }
  function displaced(side: AutoMovieHumanSide, seconds: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(placed[side](seconds).ankle, entry[side].ankle);
  }
  // The stance's turn so far: each repetition's share of its whole span.
  function turnedBy(seconds: number): number {
    let sum: number = 0;
    for (let k: number = 0; k < count; ++k)
      sum += progress([lift + k * span, lift + (k + 1) * span], seconds);
    return turn * sum;
  }
  // The root's carry is added to whatever places the root beneath (the
  // entry, a flight's arc), so it claims no channel.
  const root: IAutoMovieMotionHumanModifier = {
    name: "shuffle.root",
    stage: "warp",
    channels: ["root"],
    influence: { from: lift, to: duration, rise: 0, fall: 0, peak: 1 },
    write: (write: IAutoMovieMotionHumanModifier.IWrite): IAutoMovieMotionHumanPosture => {
      const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          displaced("left", write.seconds),
          displaced("right", write.seconds),
        ),
        0.5,
      );
      return {
        ...write.posture,
        root: AutoMovieEngineVector3.add(write.posture.root, { x: mean.x, y: 0, z: mean.z }),
        yaw: write.posture.yaw + turnedBy(write.seconds),
      };
    },
  };
  // Each foot's plants, as shares of the act: between its swings, and
  // through a pivot.
  const ground = { kind: "ground" } as const;
  function plants(side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] {
    if (side === free) return [];
    const out: IAutoMovieMotionHumanContactWindow[] = [];
    let open: number = 0;
    for (let k: number = 0; k < count && side !== props.pivot; ++k) {
      const w: readonly [number, number] | undefined = windowOf(side, k);
      if (w === undefined) break;
      // A foot in the air at the entry bears nothing before it lands.
      if (w[0] > open && !(k === 0 && side === airborne))
        out.push({ part: `${side}Foot`, kind: "plant", from: open / duration, to: w[0] / duration, support: ground });
      open = w[1];
    }
    out.push({ part: `${side}Foot`, kind: "plant", from: open / duration, to: 1, support: ground });
    return out;
  }
  const events: IAutoMovieMotionEvent[] = Array.from(
    { length: count },
    (_: unknown, k: number): IAutoMovieMotionEvent => ({
      name: `step${k + 1}`,
      share: (lift + (k + 1) * span) / duration,
    }),
  );
  return {
    primitives: [...leg("left"), ...leg("right")],
    modifiers: [root],
    contacts: [...plants("left"), ...plants("right")],
    events,
    first,
  };
}
export namespace motionHumanShuffle {
  /*
   * The steps' primitives, their feet's plants, their events and the foot
   * that moved first.
   */
  export interface IResult {
    /*
     * The moving legs' writers.
     */
    primitives: IAutoMovieMotionHumanPrimitive[];

    /*
     * The root's carry, added over whatever places the root.
     */
    modifiers: IAutoMovieMotionHumanModifier[];

    /*
     * Each foot's plants, as shares of the act's duration.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];

    /*
     * `step<k>` at the end of each repetition, as shares of the act.
     */
    events: IAutoMovieMotionEvent[];

    /*
     * The foot that moved first.
     */
    first: AutoMovieHumanSide;
  }
}

/*
 * Refuses a window that does not close after it opens, on its axis.
 */
function ordered(axis: string, value: string, from: number, to: number): void {
  if (!(to > from))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: from, maximum: null, unit: "s", open: "minimum" },
      reason: `the window closes at ${to} s, not after it opens at ${from} s`,
      fix: "close the window at an instant after the one that opens it",
    });
}

/*
 * The minimum-jerk progress over a window at a second, held at both ends.
 */
function progress(window: readonly [number, number], seconds: number): number {
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, (seconds - window[0]) / (window[1] - window[0]))),
  );
}

/*
 * The other side.
 */
function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/*
 * The horizontal unit forward of a heading, degrees about +Y.
 */
function heading(yaw: number): IAutoMovieVector3 {
  const r: number = (yaw * Math.PI) / 180;
  return { x: Math.sin(r), y: 0, z: Math.cos(r) };
}

/*
 * A foot's place turned about a vertical axis through a centre and moved.
 */
function turned(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
  turn: number,
  travel: IAutoMovieVector3,
): IAutoMovieMotionHumanFoot.IPlacement {
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, turn);
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(foot.ankle, centre);
  return {
    ankle: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(centre, AutoMovieEngineQuaternion.rotateVector(yaw, arm)),
      travel,
    ),
    rotation: AutoMovieEngineQuaternion.normalize(AutoMovieEngineQuaternion.multiply(yaw, foot.rotation)),
  };
}

/*
 * A foot's place reflected across the vertical plane through a centre that
 * contains the facing: the ankle mirrored, and the rotation reflected, its
 * axis's part along the plane's normal kept and the rest reversed.
 */
function mirror(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
  facing: IAutoMovieVector3,
): IAutoMovieMotionHumanFoot.IPlacement {
  const normal: IAutoMovieVector3 = { x: facing.z, y: 0, z: -facing.x };
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(foot.ankle, centre);
  const across: number = AutoMovieEngineVector3.dot(arm, normal);
  const q: IAutoMovieQuaternion = foot.rotation;
  const along: number = q.x * normal.x + q.y * normal.y + q.z * normal.z;
  return {
    ankle: AutoMovieEngineVector3.subtract(foot.ankle, AutoMovieEngineVector3.scale(normal, 2 * across)),
    rotation: AutoMovieEngineQuaternion.normalize({
      x: -q.x + 2 * along * normal.x,
      y: -q.y + 2 * along * normal.y,
      z: -q.z + 2 * along * normal.z,
      w: q.w,
    }),
  };
}
