import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { sided } from "../social-act/sided";
import type { IExerciseMove } from "./IExerciseMove";
import type { IFloorLift } from "./IFloorLift";
import { exerciseLoad } from "./exerciseLoad";
import { BETWEEN_SHOULDERS } from "./places/BETWEEN_SHOULDERS";
import { barOnFloor } from "./places/barOnFloor";
import type { repeatedExercise } from "./repeatedExercise";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * The shares of the way up and of the way down that each phase takes. They are authored;
 * the pull quickens, the catch is brief and the recovery is slow.
 */
const UP = {
  firstPull: 0.3,
  transition: 0.11,
  secondPull: 0.11,
  flight: 0.06,
  catch: 0.12,
  recovery: 0.3,
} as const;
const DOWN = { toThighs: 0.45, toFloor: 0.55 } as const;

/**
 * Lift a weight from the floor in one pull, drop under it, stand up with it and take it
 * down again.
 *
 * The heels leave the floor with the second pull, both feet leave it as the body drops
 * under the weight, and they land flat and a little wider.
 *
 * @param props The lift, its count and seconds and the weight; empty hands when absent.
 * @returns The set. Repetition `n` leaves the floor at `concentricStart<n>`, passes the knees
 *   at `pulled<n>`, stands under the bar at `power<n>` and at full stretch at `extended<n>`,
 *   lands at `received<n>`, is lowest at `caught<n>`, stands at `top<n>`, starts down at
 *   `eccentricStart<n>` and has the weight on the floor at `bottom<n>`.
 */
export function floorLift(props: floorLift.IProps): IAutoMovieMotionHumanPlay {
  const { name, lift, count, tempo, pause, enter, release, load, manner } = props;
  const inBoth = load !== undefined && "grips" in load ? load : undefined;
  const place = (at: IExerciseMove.Place): IAutoMovieMotionFrameTarget =>
    at === "floor" ? barOnFloor(inBoth?.rests) : at;
  const { pulled, power, caught } = lift.weight;
  /** The start position is taken here for the first time. */
  const opens: string = enter === undefined ? "start" : "concentricStart1";
  const grounded: string = tempo.bottomPauseDuration === 0
    ? opens
    : "concentricStart";
  const held = exerciseLoad(load, inBoth === undefined ? undefined : {
    frame: BETWEEN_SHOULDERS,
    keys: [
      { time: grounded, at: place("floor") },
      { time: "pulled", at: place(pulled) },
      { time: "power", at: place(power) },
      { time: "extended", at: place(power) },
      { time: "received", at: place(caught) },
      { time: "eccentricStart", at: place(caught) },
      { time: "lowered", at: place(power) },
      { time: "bottom", at: place("floor") },
      ...(release === undefined ? [] : [{ time: "end", at: "entered" as const }]),
    ],
  });
  const part = (
    of: number,
    share: number,
  ): IAutoMovieMotionHumanPhases.Length => ({
    type: "part",
    of,
    share,
  });
  const up = (share: number) => part(tempo.concentricDuration, share);
  const down = (share: number) => part(tempo.eccentricDuration, share);
  const feet = (
    point: "sole" | "ball", more: (side: AutoMovieHumanSide) => object = () => ({}),
  ): IAutoMovieMotionHumanPartSupport.IStance<string>["contacts"] =>
    SIDES.map((side) => ({
      effector: { type: "foot" as const, side, point },
      ...more(side),
    }));
  const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
    ...(enter === undefined ? [] : [{ time: "start", posture: "entered" as const, stop: true }]),
    { time: grounded, posture: lift.start, stop: true },
    { time: "pulled", posture: lift.pulled, stop: false },
    { time: "power", posture: lift.power, stop: false },
    { time: "extended", posture: lift.extended, stop: false },
    { time: "received", posture: lift.received, stop: false },
    { time: "caught", posture: lift.caught, stop: true },
    { time: "top", posture: lift.stood, stop: true },
    ...(pause === 0 ? [] : [{ time: "eccentricStart", posture: lift.stood, stop: true }]),
    { time: "lowered", posture: lift.lowered, stop: false },
    { time: "bottom", posture: lift.start, stop: true },
    ...(release === undefined ? [] : [
      ...(tempo.bottomPauseDuration === 0 ? [] : [{ time: "release", posture: lift.start, stop: true }]),
      { time: "end", posture: "entered" as const, stop: true },
    ]),
  ];
  const cut = [
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      keep: ["stanceFoot"],
    },
  ] as const;
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", name: "stance", operation: "support" },
      parts: held.parts,
      policy: {
        decisive: `top${count}`,
        interrupts: { stand: cut, walk: cut, workout: cut, exercise: cut },
      },
    },
    binding: {
      cycle: {
        count,
        first: "concentricStart",
        last: "bottom",
        boundary: "next",
      },
      timing: {
        phases: [
          ...(enter === undefined ? [] : [{ name: "prepare", length: enter }]),
          { name: "concentricStart", length: up(UP.firstPull) },
          { name: "pulled", length: up(UP.transition) },
          { name: "power", length: up(UP.secondPull) },
          { name: "extended", length: up(UP.flight) },
          { name: "received", length: up(UP.catch) },
          { name: "caught", length: up(UP.recovery) },
          { name: "top", length: pause, still: true },
          { name: "eccentricStart", length: down(DOWN.toThighs) },
          { name: "lowered", length: down(DOWN.toFloor) },
          { name: "bottom", length: tempo.bottomPauseDuration, still: true },
          ...(release === undefined ? [] : [{ name: "release", length: release }]),
        ],
        names: {
          start: "enter",
          eccentricStart: "lower",
          concentricStart: "rise",
          end: "relax",
        },
        ...(manner === undefined ? {} : { manner }),
      },
      operands: {
        stance: AutoMovieMotionHumanBase.supportOnClock<string>({
          stances: [
            { time: "start", contacts: feet("sole") },
            { time: "power", contacts: feet("ball", () => ({ kind: "pivot" })) },
            { time: "extended", contacts: [] },
            {
              time: "received",
              contacts: feet("sole", (side) => ({ target: wider(side) })),
            },
          ],
          keys,
          flights: [{ start: "extended", end: "received" }],
          balance: "free",
          ends: "standing",
        }),
        ...held.operands,
      },
    },
  };
}

/** Companion types of {@link floorLift}. */
export namespace floorLift {
  export interface IProps extends Omit<
    repeatedExercise.IProps,
    "move" | "side"
  > {
    /** The positions of the lift. */
    lift: IFloorLift;
  }
}

/** A sole a little wider than the shoulder, as far ahead as it stands. */
function wider(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
  const from: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: sided("sole", side),
  };
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? 1.1 : -1.1 } },
    y: { from },
    z: { from },
  };
}
