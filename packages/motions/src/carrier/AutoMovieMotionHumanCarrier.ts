import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/** Actions for a performer working with or crossing between carriers. */
export namespace AutoMovieMotionHumanCarrier {
  /**
   * Take two short steps between named, level carrier surfaces.
   *
   * Both feet enter planted on `from`. The lead sole lands on `to` while
   * the trailing sole still bears on `from`. The trailing landing is decisive.
   * Both soles and the root then hold their marks in the destination frame.
   * Stationary and co-moving docks are checked at entry and trailing touchdown.
   * Cuts to standing or walking open at the decisive `trailContact`.
   *
   * @param context The entered stance, named rectangular surfaces and film offset.
   * @returns The prepared transfer, contact cues and live carrier inputs.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `from`, `to` or `landing`
   *   for missing or ineligible surface geometry, a displaced dock, an
   *   unsupported entry or a landing outside the short-step reach.
   *   `base` on `seconds` for duration outside 1.2 to 3 seconds, or on
   *   `docking` for an unsupported docking mode.
   * @mechanics delegated
   */
  export function supportTransfer(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer>,
  ): IAutoMovieMotionHumanPrepared {
    const { phases, base } = AutoMovieMotionHumanStep.dock(context, {
      ...context.params,
      cues: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [],
      decisive: "trailContact",
      family: "supportTransfer",
      interrupts: DOCK_CUTS,
    });
  }

  /** One level leg with the carrier already in its travelling attitude. */
  export interface IParams extends IAutoMovieMotionHumanCustody.IMeasurePush {
    /** The walker's destination on the floor, in world metres. */
    to: IAutoMovieVector3;

    /** The carrier's world pose at the stop, with its wheels on the floor. */
    arrival: IAutoMovieRigidTransform;

    /** Seconds at rest on the handles after stopping. Zero when absent. */
    settle?: number;

    /** Keep the first hand's grip past the act. Release at the end when absent. */
    retain?: boolean;
  }

  /** The carrier, handles and paired destinations of a forward push. */
  export type IPushCart = Omit<IParams, "direction">;

  /**
   * Push a cart or trolley ahead and stop on its handles.
   *
   * @param context The loaded cart, handles and forward travel marks.
   * @returns The pushing row of {@link push}, with its authored exit.
   * @throws {AutoMovieMotionHumanRefusal} As {@link push}.
   * @mechanics delegated
   */
  export function pushCart(
    context: IAutoMovieMotionHumanActionContext<IPushCart>,
  ): IAutoMovieMotionHumanPrepared {
    return push({
      ...context,
      params: { ...context.params, direction: "push" },
    });
  }

  /**
   * Walk a loaded carrier along one level leg and stop.
   *
   * Enter on both feet with the hands at the handles and the carrier in its
   * rolling attitude. Use one hand for a suitcase's extended pull bar
   * or a stroller's single handle. Give distinct sites for a cart, wheelchair,
   * bed or raised wheelbarrow steered with both hands. Include cargo or the
   * passenger's mass in weight-based resistance. Bind a visible passenger to
   * the carrier separately.
   *
   * For a push, place the floor mark ahead on the entry heading. For a pull,
   * place it behind the walker, who keeps facing the carrier. Give the
   * walker's floor mark and the
   * carrier's arrival pose together, keeping the handles in reach. The
   * carrier starts in its scene pose and follows the world-space keys
   * supplied to `Custody.push`. Wheel articulation, a wheelbarrow's initial
   * lift and forward towing of a trailing suitcase require separate motion.
   *
   * `roll` starts the walk and the handle windows. The closing footfall
   * sets the decisive `stop`. The grip continues through the authored
   * `settle` time. `release` at the end permits a cut to stand or walk.
   * With `retain` the release is omitted and a cut to stand keeps the grip.
   * The measured resistance sets the walking pace and the trunk effort.
   * Replaying the same occurrence keeps the foot schedule and cue times.
   *
   * @param context The standing occurrence, loaded carrier and paired marks.
   * @returns The prepared walk, carrier path, grip windows and cuts.
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported entry base,
   *   unplanted feet, negative settle time, invalid resistance, missing
   *   handle, conflicting handle claims or an unreachable grip.
   * @see https://doi.org/10.1007/BF00242278
   * @see https://doi.org/10.1080/00140130600665869
   * @mechanics delegated
   */
  export function push(
    context: IAutoMovieMotionHumanActionContext<IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const params: IParams = context.params;
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const effort: IAutoMovieMotionHumanCustodyPushed =
      AutoMovieMotionHumanRefusal.unwrap(
        AutoMovieMotionHumanCustody.measurePush(context, params),
      );
    const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
      AutoMovieMotionHumanStep.prepareLocomote(context, {
        mode: "walk",
        path: [params.to],
        speed: effort.speed,
        armSwing: 0,
        ...(params.direction === "pull"
          ? { facing: { type: "yaw", yaw: context.entry.posture.yaw } }
          : {}),
      });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "roll" | "stop" | "release" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "roll", length: walk.end, fixed: true },
        { name: "stop", length: params.settle ?? 0, fixed: true },
      ],
      names: params.retain ? {} : { end: "release" },
    });
    const base: IAutoMovieMotionHumanPreparedPart = walk.place({
      phases,
      start: "roll",
      end: "stop",
    });
    const carrier: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanCustody.push(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          carrier: params.carrier,
          handles: params.handles,
          direction: params.direction,
          resistance: params.resistance,
          phases,
          start: "roll",
          end: "stop",
          path: [
            {
              time: "roll",
              pose: context.prop(params.carrier).frame(context.offset),
            },
            { time: "stop", pose: params.arrival },
          ],
          ...(params.retain ? {} : { release: "release" }),
        },
      );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [carrier],
      decisive: "stop",
      family: "pushCarrier",
      interrupts: params.retain ? retentiveCuts : releasedCuts,
    });
  }
}

/** Both destination plants are available to a standing continuation. */
const DOCK_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "trailContact", end: 1 },
        keep: ["stanceFoot"],
      },
      {
        target: "walk",
        window: { start: "trailContact", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  });

/** Leaving a stopped carrier can keep the first hand's grip. */
const retentiveCuts: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "stop", end: 1 },
        keep: ["grip"],
        blend: "deliberate",
      },
    ],
  });

/** Standing and walking are free of the carrier once the hold ends. */
const releasedCuts: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "release", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "release", end: 1 },
        blend: "deliberate",
      },
    ],
  });
