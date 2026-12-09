import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BAR_POSES } from "./BAR_POSES";
import type { IBarRepetition } from "./IBarRepetition";
import type { IBarStance } from "./IBarStance";

/** The two feet, as hang effectors. */
const FEET: readonly IAutoMovieMotionHumanBase.IHoldEffector[] = [
  { type: "foot", side: "left" },
  { type: "foot", side: "right" },
];

/** The two hands, as hang effectors. */
const HANDS: readonly IAutoMovieMotionHumanBase.IHoldEffector[] = [
  { type: "hand", side: "left" },
  { type: "hand", side: "right" },
];

/**
 * The stances of the bar exercises over the hang planner
 * (`AutoMovieMotionHumanBase.hang`): the mount from standing, the repeated
 * keys and the drop back to the floor. Move seconds are provisional staging
 * values: about a second to take or leave a bar, and a pull-up's 1 s up and
 * 1.5 s down (NSCA's Essentials of Strength Training and Conditioning, 4th
 * ed.).
 */
export namespace barStances {
  /**
   * Whether both hands already hold at the entry, as after a set that stayed
   * on the bar.
   *
   * @param entry The entry state.
   * @returns True when both hands bear or grip at the entry.
   */
  export function held(entry: IAutoMovieMotionHumanEntryState): boolean {
    return (["leftHand", "rightHand"] as const).every((hand) =>
      entry.supports.some(({ part }) => part === hand),
    );
  }

  /**
   * Both hands closed on one bar, the grips `width` metres apart along its +X,
   * the left hand on the +X side.
   *
   * @param bar The bar's site.
   * @param width Metres between the grips.
   */
  export function grips(
    bar: IAutoMovieMotionFrameTargetSite,
    width: number,
  ): IAutoMovieMotionHumanBase.IHold[] {
    return (["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold => ({
        effector: { type: "hand", side },
        target: {
          type: "offset",
          of: bar,
          transform: {
            position: {
              x: side === "left" ? width / 2 : -width / 2,
              y: 0,
              z: 0,
            },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        kind: "grip",
      }),
    );
  }

  /**
   * Each palm pressing down on its own one of two parallel bars.
   *
   * @param left The bar on the performer's left.
   * @param right The bar on the performer's right.
   */
  export function presses(
    left: IAutoMovieMotionFrameTargetSite,
    right: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanBase.IHold[] {
    return [
      { effector: HANDS[0]!, target: left, kind: "bear" },
      { effector: HANDS[1]!, target: right, kind: "bear" },
    ];
  }

  /**
   * Both soles on the floor where they stand.
   *
   * @param soles The left and the right sole, world metres.
   */
  export function feet(
    soles: readonly [IAutoMovieVector3, IAutoMovieVector3],
  ): IAutoMovieMotionHumanBase.IHold[] {
    return FEET.map(
      (effector, i: number): IAutoMovieMotionHumanBase.IHold => ({
        effector,
        target: { type: "surface", under: soles[i]! },
      }),
    );
  }

  /**
   * Take the bar from standing and leave the floor: the hands reach it with
   * the feet still down (`grip`), then the feet let go (`off`) and the body
   * settles into `settled`.
   *
   * @param hands The hand holds.
   * @param soles The foot holds.
   * @param reach The posture with the hands on the bar and the feet down.
   * @param settled The posture held on the hands alone.
   * @param off The event of the posture held on the hands alone.
   */
  export function mount(
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    soles: readonly IAutoMovieMotionHumanBase.IHold[],
    reach: IAutoMovieMotionHumanLieDown.IPose,
    settled: IAutoMovieMotionHumanLieDown.IPose,
    off: string,
  ): IBarStance[] {
    return [
      {
        event: "grip",
        seconds: 1,
        stance: { holds: [...hands, ...soles], prefer: reach },
      },
      {
        event: off,
        seconds: 0.6,
        stance: { holds: hands, free: FEET, prefer: settled },
      },
    ];
  }

  /**
   * Repeat a move out and back on the same holds.
   *
   * @param hands The hand holds.
   * @param count Whole repetitions.
   * @param rep The repetition's events, postures and seconds.
   */
  export function repeat(
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    count: number,
    rep: IBarRepetition,
  ): IBarStance[] {
    return Array.from({ length: count }, (_, i: number): IBarStance[] => [
      { event: `${rep.out}${i + 1}`, seconds: rep.going, stance: { holds: hands, prefer: rep.reached } },
      { event: `${rep.back}${i + 1}`, seconds: rep.coming, stance: { holds: hands, prefer: rep.rest } },
    ]).flat();
  }

  /**
   * Drop back to the floor and stand: the feet set down with the hands still
   * on (`landed`), then the hands let go (`stood`).
   *
   * @param hands The hand holds.
   * @param soles The foot holds.
   * @param reach The posture with the hands on and the feet down.
   */
  export function dismount(
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    soles: readonly IAutoMovieMotionHumanBase.IHold[],
    reach: IAutoMovieMotionHumanLieDown.IPose,
  ): IBarStance[] {
    return [
      {
        event: "landed",
        seconds: 0.8,
        stance: { holds: [...hands, ...soles], prefer: reach },
      },
      {
        event: "stood",
        seconds: 0.8,
        stance: { holds: soles, free: HANDS, prefer: BAR_POSES.stood },
      },
    ];
  }
}
