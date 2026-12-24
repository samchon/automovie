import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export interface IArmSwivelConstraintResult {
  /** Shared swivel offset in degrees about the shoulder-to-wrist chord from enteredLimbPole. */
  readonly swivelDegrees: number;
  /** Solved extra coordinates matching props.extra.seed length. */
  readonly extra: readonly number[];
  /** Fitted pose and resolved bones at each input key, in input order. */
  readonly keyPoses: readonly {
    readonly pose: IAutoMoviePose;
    readonly bones: IAutoMovieResolvedBones;
  }[];
  /** World-space elbow bend pole for any subject frame and wrist position using the solved swivel. */
  readonly poleAt: (
    owner: Pick<Reader.ISubject, "root" | "bones">,
    wristPosition: Vector,
  ) => Vector | undefined;
  /** Total LM iterations run (0 on Stage A fast path). */
  readonly lmIterations: number;
}
