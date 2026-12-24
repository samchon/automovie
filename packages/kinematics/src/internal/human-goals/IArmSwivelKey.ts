import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyGeometry } from "../performance/IBodyGeometry";

export interface IArmSwivelKey {
  readonly instant: Reader.IInstant;
  readonly owner: Reader.ISubject;
  /** Prescribed or parameterized wrist target as a function of optional extra coordinates. */
  readonly wrist: (extra: readonly number[]) => IAutoMovieResult<
    { readonly position: Frame["position"]; readonly rotation?: Frame["rotation"] },
    IAutoMovieCompilerFinding,
    null
  >;
  /** Optional contact point forwarded to prepareLimbFit. */
  readonly contact?: Vector;
  /** Optional effector point limits forwarded to prepareLimbFit. */
  readonly limits?: readonly IAutoMovieHumanEffectorPointLimit[];
  /** Optional pre-adjusted base pose/bones (for example, opened thumb on flat palm body contact). */
  readonly base?: {
    readonly pose: IAutoMoviePose;
    readonly bones: IAutoMovieResolvedBones;
  };
  /** Optional counterpart collision geometry and bone frames at this key (partner or prop). */
  readonly counterpart?: {
    readonly geometry: IBodyGeometry;
    readonly frames: ReadonlyMap<string, Frame>;
  };
}
