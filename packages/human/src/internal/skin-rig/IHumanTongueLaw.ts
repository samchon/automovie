import type { IAutoMovieHumanTonguePose } from "@automovie/interface";

import type { AutoMovieHumanFaceChannel } from "../../skeleton/rig/AutoMovieHumanFaceChannel";

/**
 * A tongue's rig as laws: where its joints sit and how each tongue pose field
 * moves them.
 *
 * Only the midline and the person's left are listed. The right mirrors the left
 * across the midsagittal plane.
 */
export interface IHumanTongueLaw {
  /**
   * The measured tongue's length from its furthest-back point to its tip, mm.
   * A tongue scales the slides by its own length over it.
   */
  readonly length: number;

  /**
   * How far the tongue may lie off the arc of its greatest bend in any one motion between
   * two joints, mm. A joint that would lie off by more becomes several (`divideHumanTongue`).
   */
  readonly sag: number;

  /** The helper joints, each after its parent. */
  readonly joints: readonly IHumanTongueLaw.IJoint[];

  /** Each field's motion of each helper. */
  readonly motions: readonly IHumanTongueLaw.IMotion[];

  /**
   * The poses that each channel of the face takes the tongue through, by the weight at which it
   * stands in each. It starts from rest and goes in a straight line between them, and the last one
   * stands at the full weight.
   */
  readonly channels: Readonly<
    Partial<Record<AutoMovieHumanFaceChannel, readonly IHumanTongueLaw.IStage[]>>
  >;
}
export namespace IHumanTongueLaw {
  /** A pose of the tongue on the way of a channel. */
  export interface IStage {
    /** The weight of the channel, rising from one stage to the next, 1 at the last one. */
    readonly at: number;

    /** The fields that the pose sets. */
    readonly pose: Readonly<Partial<Record<keyof IAutoMovieHumanTonguePose, number>>>;
  }

  /** One helper joint at rest. */
  export interface IJoint {
    readonly helper: string;

    /** The helper or bone it rides. */
    readonly parent: string;

    /** Whether `vertical` counts lengths from the tip or shares of the section. */
    readonly basis: "tip" | "section";

    /** Distance back from the tip as a share of the length. */
    readonly station: number;

    /** Lateral share of the section's half width, negative on the person's left. */
    readonly lateral: number;

    /** Rise from the tip in lengths, or share from the underside to the dorsum. */
    readonly vertical: number;
  }

  /** One field's motion of one helper at full weight. */
  export interface IMotion {
    readonly field: keyof IAutoMovieHumanTonguePose;

    /** The field's sign that the motion answers. */
    readonly direction: 1 | -1;

    readonly helper: string;

    /**
     * Flexion, abduction and twist in degrees, and the slide in the parent's
     * frame in mm on the measured tongue (+X forward, +Y up, +Z the person's
     * right).
     */
    readonly values: readonly [number, number, number, number, number, number];
  }
}
