import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieBody } from "./IAutoMovieBody";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/**
 * Required mass and decoration ownership specification supplied by a generator
 * provider to shared model assembly (`IAutoMovieCompilerModelProvider.IAssembly`).
 *
 * Every drawn part listed in `parts` either belongs to one entry of
 * {@link bodies}, is explicitly listed in {@link decorations}, or is treated as
 * an unowned drawing contribution of unknown mass. A decoration-only model
 * states an empty {@link bodies} list with all drawn part ids in
 * {@link decorations}.
 */
export interface IAutoMovieAssemblyMass {
  /** Generated bodies with their owned part ids and explicit mass statements. */
  readonly bodies: readonly IAutoMovieAssemblyMass.IBody[];

  /**
   * Part ids explicitly declared as visual decoration carrying no mass
   * contribution. Absent, no part is declared as decoration.
   */
  readonly decorations?: readonly string[];

  /** Optional non-mass surface contact and flight properties. */
  readonly contact?: Omit<IAutoMovieBody, "mass" | "centerOfMass">;
}

export namespace IAutoMovieAssemblyMass {
  /** One generated body owned by an assembled model. */
  export interface IBody {
    /** Public owner identifier of this generated body. */
    readonly id: string;

    /** Carrying rig link identifier, or `null` for the model root frame. */
    readonly link?: string | null;

    /** Drawn part ids owned by this body (none share an extra mass of their own). */
    readonly parts: readonly string[];

    /** Explicit mass statement of this body. */
    readonly mass: Declared;
  }

  /** Explicit mass statement for one generated body. */
  export type Declared =
    | {
        readonly type: "known";

        /**
         * Positive mass in kilograms.
         *
         * @exclusiveMinimum 0
         */
        readonly kg: number;

        /** Center of mass in the owning frame, metres; `null` or absent when omitted. */
        readonly center?: IAutoMovieVector3 | null;

        /** Inertia tensor about {@link center} in the owning frame, kg m²; `null` or absent when omitted. */
        readonly moments?: IAutoMovieCompiledModel.IInertia | null;
      }
    | {
        readonly type: "weightless";
        readonly kg: 0;
      }
    | {
        readonly type: "unknown";
      };
}
