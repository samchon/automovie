import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanLeg } from "./AutoMovieMotionHumanLeg";

/*
 * The primitives of one fighting-stance step (`AutoMovieMotionHumanStep.shuffle`):
 * each moving foot from where the entry stood it to the same place moved by
 * the travel, on its own window, and the root carried by the mean of the two
 * feet's travel so the pelvis stays over the base.
 *
 * A stepping foot rides `AutoMovieMotionHumanLeg.arc` on the phases'
 * minimum-jerk progress, lifted by the clearance; a dragged foot rides the same
 * progress with no lift. Each foot holds its landed place to the end of the
 * act, so the base never takes it back. The plants are each foot's windows on
 * the floor, as shares of the act's duration; a dragged foot bears no plant
 * while it slides.
 */
export function motionHumanShuffle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  clearance: number,
): motionHumanShuffle.IResult {
  const travel: IAutoMovieVector3 = { x: props.travel.x, y: 0, z: props.travel.z };
  if (!(AutoMovieEngineVector3.length(travel) > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "travel",
      value: props.travel,
      reason: "the stance's step travels no horizontal distance",
      fix: "give a horizontal travel in metres, or leave the feet to the base",
    });
  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    context.entry.feet;
  const first: AutoMovieHumanSide =
    props.first ??
    (AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(feet.right.ankle, feet.left.ankle),
      travel,
    ) > 0
      ? "right"
      : "left");
  const other: AutoMovieHumanSide = first === "left" ? "right" : "left";
  const duration: number = props.phases.duration;
  const lift: number = props.phases.at(props.from);
  const land: number = props.phases.at(props.to);
  if (!(land > lift))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.to,
      feasible: { kind: "range", minimum: lift, maximum: null, unit: "s", open: "minimum" },
      reason: `the first foot lands at ${land} s, not after it lifts at ${lift} s`,
      fix: "land the first foot at an instant after the one it lifts at",
    });
  const follow: IAutoMovieMotionHumanStep.IFollow<Instant> | undefined =
    props.follow;
  const window: readonly [number, number] | undefined =
    follow === undefined
      ? undefined
      : [props.phases.at(follow.from), props.phases.at(follow.to)];
  if (follow !== undefined && window !== undefined) {
    if (!(window[1] > window[0]))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow.to",
        value: follow.to,
        feasible: { kind: "range", minimum: window[0], maximum: null, unit: "s", open: "minimum" },
        reason: `the following foot stands again at ${window[1]} s, not after it starts at ${window[0]} s`,
        fix: "end the follow at an instant after the one it starts at",
      });
    const earliest: number = follow.type === "step" ? land : lift;
    if (window[0] < earliest - 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow.from",
        value: follow.from,
        feasible: { kind: "range", minimum: earliest, maximum: null, unit: "s" },
        reason:
          follow.type === "step"
            ? `the trailing foot would lift at ${window[0]} s, before the first lands at ${land} s`
            : `the trailing foot would slide at ${window[0]} s, before the first lifts at ${lift} s`,
        fix:
          follow.type === "step"
            ? "lift the trailing foot once the first has landed, or drag it"
            : "start the drag once the first foot has lifted",
      });
  }
  // A foot's share of its travel at a second: the phases' minimum-jerk
  // progress over its window, 0 for a foot that stays.
  function moved(side: AutoMovieHumanSide, seconds: number): number {
    if (side === first) return props.phases.share(props.from, props.to, seconds);
    return follow === undefined
      ? 0
      : props.phases.share(follow.from, follow.to, seconds);
  }
  function foot(
    side: AutoMovieHumanSide,
    span: readonly [number, number],
    rise: number,
  ): IAutoMovieMotionHumanPrimitive {
    const arc: (progress: number) => IAutoMovieMotionHumanFoot.IPlacement =
      AutoMovieMotionHumanLeg.prepareArc(
        feet[side],
        {
          ankle: AutoMovieEngineVector3.add(feet[side].ankle, travel),
          rotation: feet[side].rotation,
        },
        rise,
      );
    const primitive: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanLeg.place({
      body: context.body,
      side,
      from: span[0],
      to: duration,
      placement: (
        _: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanFoot.IPlacement => arc(moved(side, seconds)),
      planted: (seconds: number): boolean =>
        seconds <= span[0] || seconds >= span[1],
    });
    return { ...primitive, reads: ["root", `${side}Leg`] };
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [
    foot(first, [lift, land], clearance),
    ...(follow === undefined || window === undefined
      ? []
      : [foot(other, window, follow.type === "step" ? clearance : 0)]),
    {
      channels: ["root"],
      from: lift,
      to: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineVector3.scale(
            travel,
            (moved("left", seconds) + moved("right", seconds)) / 2,
          ),
        ),
      }),
    },
  ];
  // Each foot's plants: before it leaves and after it stands again; a foot
  // that stays bears throughout.
  function plants(
    side: AutoMovieHumanSide,
    span: readonly [number, number] | undefined,
  ): IAutoMovieMotionHumanContactWindow[] {
    const ground = { kind: "ground" } as const;
    if (span === undefined)
      return [{ part: `${side}Foot`, kind: "plant", from: 0, to: 1, support: ground }];
    return [
      { part: `${side}Foot`, kind: "plant", from: 0, to: span[0] / duration, support: ground },
      { part: `${side}Foot`, kind: "plant", from: span[1] / duration, to: 1, support: ground },
    ];
  }
  return {
    primitives,
    contacts: [
      ...plants(first, [lift, land]),
      ...plants(other, window),
    ],
    first,
  };
}
export namespace motionHumanShuffle {
  /*
   * The step's primitives, its feet's plants and the foot that moved first.
   */
  export interface IResult {
    /*
     * The two legs' and the root's writers.
     */
    primitives: IAutoMovieMotionHumanPrimitive[];

    /*
     * Each foot's plants, as shares of the act's duration.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];

    /*
     * The foot that moved first.
     */
    first: AutoMovieHumanSide;
  }
}
