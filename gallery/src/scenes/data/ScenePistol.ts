import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/**
 * Where a shooter holds a pistol, seen from the eye toward the mark and in
 * shares of the shooter's own arm, so that every body holds it alike.
 *
 * @todo Waits for `AutoMovieMotionHumanFirearm` to bring these carriages with
 *   their names. Then the names replace this table.
 */
export namespace ScenePistol {
  /** A way to hold the pistol; `recoil` is the top of its kick. */
  export type Carriage = "aim" | "highReady" | "lowReady" | "recoil";

  /** The front sight along and above the line of sight, in arms, and the muzzle's rise from it, degrees. */
  interface IPlace {
    along: number;
    above: number;
    rise: number;
  }

  /** Authored form. */
  const PLACES: Readonly<Record<Carriage, IPlace>> = {
    aim: { along: 0.92, above: 0, rise: 0 },
    highReady: { along: 0.5, above: -0.42, rise: 45 },
    lowReady: { along: 0.42, above: -1, rise: -45 },
    recoil: { along: 0.87, above: 0.03, rise: 10 },
  };

  /**
   * The front sight's frame on the right eye's line to a mark.
   *
   * @param carriage The way the pistol is held.
   * @param mark What the shooter looks at.
   * @returns The frame, +Z along the barrel and +Y up from it.
   */
  export function sight(
    carriage: Carriage,
    mark: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionFrameTargetProportional {
    const { along, above, rise }: IPlace = PLACES[carriage];
    const turn: number = (rise * Math.PI) / 180;
    return {
      type: "proportional",
      // +Y runs along the line of sight and +Z stands up from it.
      of: {
        type: "aimed",
        at: { type: "link", link: "rightEye" },
        toward: mark,
        roll: {
          type: "world",
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          },
        },
      },
      y: { shares: { upperArm: along, forearm: along } },
      z: { shares: { upperArm: above, forearm: above } },
      facing: {
        z: { x: 0, y: Math.cos(turn), z: Math.sin(turn) },
        y: { x: 0, y: -Math.sin(turn), z: Math.cos(turn) },
      },
    };
  }
}
