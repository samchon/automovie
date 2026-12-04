import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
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

/** Travel with a rigid prop already held in both hands. */
export namespace AutoMovieMotionHumanCarrying {
  /** The ground destination and the load's separate world-space arrival. */
  export interface IParams {
    /** The prop's attitude follows its keys for a box or stays level for a tray. */
    type: "box" | "tray";

    /** Subject of the free rigid prop with grip colliders, held at the entry. */
    prop: string;

    /** The prop's site already gripped by the left hand. */
    leftSite: string;

    /** The prop's site already gripped by the right hand. */
    rightSite: string;

    /** The walk's final floor point, in world metres. */
    to: IAutoMovieVector3;

    /** The prop's final world pose, with its position in metres. */
    arrival: IAutoMovieRigidTransform;

    /** A walking pace or speed in m/s. The gait's comfortable pace by default. */
    speed?: IAutoMovieMotionHumanStep.IMeasureLocomote["speed"];
  }

  /** The load and route left open by a rigid carry row. */
  export type IRigidRow = Omit<IParams, "type">;

  /**
   * Walk with a rigid box whose attitude follows the authored course.
   *
   * @param context The entered grips, walking destination and load arrival.
   * @returns The box row of {@link carry}, retaining both grips at arrival.
   * @throws {AutoMovieMotionHumanRefusal} As {@link carry}.
   * @mechanics delegated
   */
  export function carryBox(
    context: IAutoMovieMotionHumanActionContext<IRigidRow>,
  ): IAutoMovieMotionHumanPrepared {
    return carry({ ...context, params: { ...context.params, type: "box" } });
  }

  /**
   * Serve a rigid tray that stays level on the authored course.
   *
   * @param context The entered grips, walking destination and load arrival.
   * @returns The upright row of {@link carry}, retaining both grips at arrival.
   * @throws {AutoMovieMotionHumanRefusal} As {@link carry}.
   * @mechanics delegated
   */
  export function carryTray(
    context: IAutoMovieMotionHumanActionContext<IRigidRow>,
  ): IAutoMovieMotionHumanPrepared {
    return carry({ ...context, params: { ...context.params, type: "tray" } });
  }

  /**
   * Walk with a box or serve a level tray already in both hands.
   *
   * Begin standing on both feet on a level floor. Each hand starts on its
   * named prop site and keeps its entry grip offset and finger pose. The
   * prop follows one stop-to-stop world course from its displayed entry
   * pose to `arrival`, with both arms fitted to that course. Use a short
   * route whose course stays within reach of both hands throughout.
   *
   * For a tray, stage its local +Y up at entry. The custody command levels
   * its arrival attitude while preserving the position. For a box, the
   * authored arrival attitude is used as given. The speed comes from the
   * walking command and is independent of prop mass. Skill and seed add no
   * variation to this composition.
   *
   * The walk's heel strikes remain on its prepared clock. `arrive` marks
   * both the final footfall and the end of the prop course. Both grips
   * continue after arrival. A cut to `stand` opens at `arrive` and keeps the
   * grips.
   *
   * @param context The standing performer, carrying sites and destinations.
   * @returns The prepared walk, rigid course and continuing grip windows.
   * @throws {AutoMovieMotionHumanRefusal} `base` for a non-standing entry or
   *   raised foot. `parameter` for a speed outside the walk's range or a
   *   course that would jump from the displayed load. `affordance` for an
   *   unavailable prop or a hand off its site. `reach` for a grip key beyond
   *   either arm. Set both grips before walking and bring the course nearer.
   * @mechanics delegated
   */
  export function carry(
    context: IAutoMovieMotionHumanActionContext<IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { type, prop, leftSite, rightSite, to, arrival, speed }: IParams =
      context.params;
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
      AutoMovieMotionHumanStep.prepareLocomote(context, {
        mode: "walk",
        path: [to],
        ...(speed === undefined ? {} : { speed }),
      });
    const phases: IAutoMovieMotionHumanPhases<Instant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "travel", length: walk.end, fixed: true, event: false },
        ],
        names: { end: "arrive" },
      });
    const base: IAutoMovieMotionHumanPreparedPart = walk.place({
      phases,
      start: "start",
      end: "end",
    });
    const carried: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanCustody.share<Instant>(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          prop,
          frame: WORLD,
          holders: [
            { side: "left", site: leftSite },
            { side: "right", site: rightSite },
          ],
          path: [
            {
              time: "start",
              pose: context.prop(prop).frame(context.entry.time),
            },
            { time: "end", pose: arrival },
          ],
          orientation: type === "tray" ? "upright" : "hand",
          recourse: [],
        },
      );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [carried],
      interrupts: INTERRUPTS,
    });
  }
}

type Instant = "start" | "travel" | "arrive" | "end";

const WORLD: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

const INTERRUPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "arrive", end: 1 },
        keep: ["grip"],
      },
    ],
  });
