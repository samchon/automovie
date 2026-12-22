import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHumanTonguePose,
} from "@automovie/interface";

/**
 * A tongue's rig as laws: where its joints sit, how they weigh its surface and
 * how each tongue pose field moves them.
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

  /** The helper joints, each after its parent. */
  readonly joints: readonly IHumanTongueLaw.IJoint[];

  /** The joints' weight laws. */
  readonly weights: readonly IHumanTongueLaw.IWeight[];

  /** Each field's motion of each helper. */
  readonly motions: readonly IHumanTongueLaw.IMotion[];

  /** The fields that the `tongueOut` expression channel sets at full weight. */
  readonly tongueOut: Readonly<Partial<Record<keyof IAutoMovieHumanTonguePose, number>>>;
}
export namespace IHumanTongueLaw {
  /** One helper joint at rest. */
  export interface IJoint {
    readonly helper: AutoMovieSkinHelperBone;

    /** The helper or bone it rides. */
    readonly parent: AutoMovieSkinJoint;

    /** Whether `vertical` counts lengths from the tip or shares of the section. */
    readonly basis: "tip" | "section";

    /** Distance back from the tip as a share of the length. */
    readonly station: number;

    /** Lateral share of the section's half width, negative on the person's left. */
    readonly lateral: number;

    /** Rise from the tip in lengths, or share from the underside to the dorsum. */
    readonly vertical: number;
  }

  /**
   * One joint's weight as the product of its mean weights by station and by
   * phase over its mean weight: `station[i]` in the tenth of the stations
   * `[i, i + 1) / 10`, `phase[k]` in the eighth of phases round `k * 45`
   * degrees, the phase `atan2(2 v - 1, l)` of the vertical share `v` and
   * lateral share `l` (0 the right margin, 90 the dorsum, 180 the left margin,
   * 270 the underside).
   */
  export interface IWeight {
    readonly joint: AutoMovieSkinJoint;

    /** Whether the row is for the left side, whose mirror weighs the right counterpart. */
    readonly left: boolean;

    /** Mean weight over the tongue. */
    readonly mean: number;

    /** Mean weight in each tenth of the stations. */
    readonly station: readonly number[];

    /** Mean weight in each eighth of the phases. */
    readonly phase: readonly number[];
  }

  /** One field's motion of one helper at full weight. */
  export interface IMotion {
    readonly field: keyof IAutoMovieHumanTonguePose;

    /** The field's sign that the motion answers. */
    readonly direction: 1 | -1;

    readonly helper: AutoMovieSkinHelperBone;

    /**
     * Flexion, abduction and twist in degrees, and the slide in the parent's
     * frame in mm on the measured tongue (+X forward, +Y up, +Z the person's
     * right).
     */
    readonly values: readonly [number, number, number, number, number, number];
  }
}
