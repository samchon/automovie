import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanStep,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readPreparedVector } from "../../perform/internal/readPreparedCurve";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import {
  type IHumanLegKey,
  prepareHumanLegTrack,
} from "./prepareHumanLegTrack";
import { prepareHumanPart } from "./prepareHumanPart";
import { prepareHumanRootTrack } from "./prepareHumanRootTrack";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";
import { humanFootPitch } from "../../posture/internal/HumanFoot";

/*
 * Fighting-stance steps as tracks (`AutoMovieMotionHumanStep.shuffle`).
 *
 * Every step moves the stance rigidly, closed form: each foot's place is
 * turned about the pivot's ball (or the middle of the two ankles) by the turn
 * and moved by the travel; on a last step that changes lead, each foot lands
 * on the mirror, across the facing through the stance's middle, of the other
 * foot's place instead. A swinging foot is keyed at quarters of its window on
 * minimum-jerk progress (Flash and Hogan 1985), lifted by the clearance when
 * it steps and not at all when it is dragged; a pivot foot turns about its
 * ball on the floor. The root follows the mean of the two ankles' displacement
 * from the entry's and turns its heading with the stance. Each foot holds its
 * last place to the end of the act.
 */
export function prepareHumanShuffle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  clearance: number,
): IAutoMovieMotionHumanPreparedPart {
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
          ? humanFootPivot(
              context.body,
              side,
              { type: "socket", socket: "ball" },
              centre,
              humanFootHeading(from.rotation) + turn,
              humanFootPitch(from.rotation),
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
  // A foot's place part of the way through its k-th step, read at keys alone.
  function between(
    side: AutoMovieHumanSide,
    k: number,
    share: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    const start: IAutoMovieMotionHumanFoot.IPlacement = places[side][k]!;
    const end: IAutoMovieMotionHumanFoot.IPlacement = places[side][k + 1]!;
    if (side === props.pivot)
      return humanFootPivot(
        context.body,
        side,
        { type: "socket", socket: "ball" },
        prepareHumanFootPoint(context.body, side, "ball")(start),
        humanFootHeading(start.rotation) + turn * share,
        humanFootPitch(start.rotation),
      );
    const rise: number =
      side === second && follow?.type === "drag" ? 0 : clearance;
    const swung: IAutoMovieMotionHumanFoot.IPlacement =
      turn !== 0 && !(swap && k === count - 1)
        ? turned(
            start,
            centres[k]!,
            turn * share,
            AutoMovieEngineVector3.scale(travel, share),
          )
        : {
            ankle: AutoMovieEngineVector3.lerp(start.ankle, end.ankle, share),
            rotation: AutoMovieEngineQuaternion.slerp(
              start.rotation,
              end.rotation,
              share,
            ),
          };
    return {
      ankle: {
        ...swung.ankle,
        y:
          start.ankle.y +
          (end.ankle.y - start.ankle.y) * share +
          4 * rise * share * (1 - share),
      },
      rotation: swung.rotation,
    };
  }
  // A free foot is another part's: neither keyed nor planted here.
  const free: AutoMovieHumanSide | undefined =
    props.free === true && props.pivot !== undefined
      ? other(props.pivot)
      : undefined;
  // Each window's ends are stops, and the keys between them keep a turning
  // foot on its arc and a stepping one clear of the floor.
  function keys(side: AutoMovieHumanSide): IHumanLegKey[] {
    return places[side].slice(0, count).flatMap(
      (_place: IAutoMovieMotionHumanFoot.IPlacement, k: number): IHumanLegKey[] => {
        const window: readonly [number, number] | undefined = windowOf(side, k);
        return window === undefined
          ? []
          : SHARES.map(
              (share: number): IHumanLegKey => ({
                type: share === 0 || share === 1 ? "stop" : "pass",
                time: window[0] + (window[1] - window[0]) * share,
                ...(share === 0
                  ? placement(places[side][k]!)
                  : share === 1
                    ? placement(places[side][k + 1]!)
                    : between(
                        side,
                        k,
                        AutoMovieEngineMotionSampling.minimumJerkShare(share),
                      )),
              }),
            );
      },
    ).filter(
      (key: IHumanLegKey, i: number, all: readonly IHumanLegKey[]): boolean =>
        i === 0 || key.time > all[i - 1]!.time,
    );
  }
  const legs: readonly IAutoMovieMotionHumanPreparedLimb[] = SIDES.filter(
    (side: AutoMovieHumanSide): boolean =>
      side !== free && windowOf(side, 0) !== undefined,
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedLimb =>
      prepareHumanLegTrack(context, {
        side,
        keys: keys(side),
        from: lift,
        to: duration,
      }),
  );
  // The root follows the mean of the two ankles' displacement and turns with
  // the stance, keyed wherever a foot is.
  const times: readonly number[] = [
    lift,
    ...legs.flatMap(
      (leg: IAutoMovieMotionHumanPreparedLimb): readonly number[] =>
        leg.position.times,
    ),
    lift + count * span,
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        i === 0 || time > all[i - 1]!,
    );
  function carried(seconds: number): IAutoMovieVector3 {
    return legs.reduce(
      (
        sum: IAutoMovieVector3,
        leg: IAutoMovieMotionHumanPreparedLimb,
      ): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.horizontal(
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(
                readPreparedVector(leg.position, seconds),
                entry[leg.limb === "leftLeg" ? "left" : "right"].ankle,
              ),
              0.5,
            ),
          ),
        ),
      { x: 0, y: 0, z: 0 },
    );
  }
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  function rests(i: number): "stop" | "pass" {
    return i === 0 || i === times.length - 1 ? "stop" : "pass";
  }
  const root: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    from: lift,
    to: duration,
    position: times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: rests(i),
        time,
        value: AutoMovieEngineVector3.add(posture.root, carried(time)),
      }),
    ),
    rotation: Array.from(
      { length: count + 1 },
      (_unused: unknown, k: number): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time: lift + k * span,
        value: humanPostureHeading({ ...posture, yaw: posture.yaw + turn * k }),
      }),
    ),
  });
  // Each foot's plants, as shares of the act: between its swings, and through
  // a pivot.
  function plants(side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact[] {
    if (side === free) return [];
    const windows: readonly (readonly [number, number])[] = Array.from(
      { length: count },
      (_unused: unknown, k: number): readonly [number, number] | undefined =>
        side === props.pivot ? undefined : windowOf(side, k),
    ).filter(
      (
        window: readonly [number, number] | undefined,
      ): window is readonly [number, number] => window !== undefined,
    );
    return [-1, ...windows.keys()]
      .map(
        (k: number): IAutoMovieMotionHumanPreparedContact => ({
          part: `${side}Foot`,
          kind: "plant",
          from: (windows[k]?.[1] ?? 0) / duration,
          to: (windows[k + 1]?.[0] ?? duration) / duration,
          support: { kind: "ground" },
        }),
      )
      .filter(
        (contact: IAutoMovieMotionHumanPreparedContact, k: number): boolean =>
          contact.to > contact.from && !(k === 0 && side === airborne),
      );
  }
  return prepareHumanPart({
    tracks: [root, ...legs],
    contacts: SIDES.flatMap(plants),
    events: Array.from(
      { length: count },
      (_unused: unknown, k: number): IAutoMovieMotionEvent => ({
        name: `step${k + 1}`,
        share: (lift + (k + 1) * span) / duration,
      }),
    ),
  });
}

/*
 * A foot's place alone.
 */
function placement(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieMotionHumanFoot.IPlacement {
  return { ankle: foot.ankle, rotation: foot.rotation };
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The shares of a foot's window its keys stand at.
 */
const SHARES: readonly number[] = [0, 0.25, 0.5, 0.75, 1];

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
