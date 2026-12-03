import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { floorEntry } from "./floorEntry";

export namespace lieDownPosedAt {
  /*
   * A route stage's posture at a ratio toward its next key: the keys' pitch and
   * roll interpolated and the joints from the prepared blend, the root at the
   * origin, and on a stage with a roll side turned about the body's long axis
   * toward it.
   *
   * Part of `lieDown.plan`, which prepares it once per stage.
   * Parameter prepared: What the plan prepared for it.
   * Returns: The stage's posed reader, at its ratio.
   */
  export function prepareLieDownPosedAt(
    prepared: ILieDownPosedAtPrepared,
  ): (ratio: number) => IAutoMovieMotionHumanPosture {
    const { standing, from, to, rollSide, blend }: ILieDownPosedAtPrepared =
      prepared;
    const yaw: number = standing.yaw;
    const { pitch, roll }: IAutoMovieMotionHumanLieDown.IPose = from;
    const pitching: number = to.pitch - pitch;
    const rolling: number = to.roll - roll;
    function keyed(ratio: number): IAutoMovieMotionHumanPosture {
      return {
        root: { x: 0, y: 0, z: 0 },
        yaw,
        pitch: pitch + pitching * ratio,
        roll: roll + rolling * ratio,
        joints: blend(ratio),
        limbs: {},
      };
    }
    if (rollSide === undefined) return keyed;
    // From supine, turn around the body's longitudinal axis. In the
    // Ry Rx Rz chart this is Rx(-90) Ry(turn), with the horizontal
    // projection of the chest normal pointing left or right throughout.
    const turnedYaw: number = yaw + (rollSide === "left" ? 90 : -90);
    const turnedRoll: number = rollSide === "left" ? -90 : 90;
    const tipping: number = Math.abs(to.roll);
    return (ratio: number): IAutoMovieMotionHumanPosture =>
      ratio > 0
        ? {
            root: { x: 0, y: 0, z: 0 },
            yaw: turnedYaw,
            pitch: -90 + tipping * ratio,
            roll: turnedRoll,
            joints: blend(ratio),
            limbs: {},
          }
        : keyed(ratio);
  }

  /*
   * What `lieDown.plan` prepared for a stage's posed reader.
   */
  export interface ILieDownPosedAtPrepared {
    /*
     * The `standing` `lieDown.plan` prepared.
     */
    standing: floorEntry.IStart["standing"];

    /*
     * The stage's first key.
     */
    from: IAutoMovieMotionHumanLieDown.IPose;

    /*
     * The stage's next key.
     */
    to: IAutoMovieMotionHumanLieDown.IPose;

    /*
     * The side the stage rolls to: the last stage of a lateral lie's.
     */
    rollSide: AutoMovieHumanSide | undefined;

    /*
     * The stage's joint blend.
     */
    blend: (weight: number) => IAutoMovieMotionHumanPosture["joints"];
  }
}
