import type {
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBodyMaterial } from "../body-solve/IBodyMaterial";
import type { IBodySolution } from "../body-solve/IBodySolution";
import type { prepareGroupContacts } from "../group-contacts/prepareGroupContacts";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { prepareCustody } from "../human-custody/prepareCustody";
import type { prepareRootTracks } from "./prepareRootTracks";
import type { IRetainedProps } from "./retainedProps";
import type { Rigs } from "./retainedRigs";

/** What the performers, their own motion and the props give to the binding of their goals. */
export interface IKinematicBinding {
  readonly performers: readonly Reader.ISubject[];
  readonly plans: readonly ReturnType<typeof prepareRootTracks>[];
  readonly rigs: Rigs;
  readonly props: IRetainedProps;
  readonly station?: Parameters<typeof prepareCustody>[7];
  /** The parts that the performers' own motion leaves to a target law. */
  readonly pending: ReadonlySet<IHumanAction.Part>;
  readonly groups?: NonNullable<ReturnType<typeof prepareGroupContacts>["value"]>;
  readonly simulations: readonly Reader.ISimulation[];
  readonly recording: boolean;
  readonly domains: boolean;
  readonly request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">;
  /** The measured body of a performer. Without one no limb can be helped by the rest of the body. */
  measured?(id: string): IBodyMaterial | null;
  /**
   * Where a solved cloth shows one of its places. It is null where the cloth does
   * not show it, and undefined for a place that is not on a cloth.
   */
  cloth?(prop: string, site: string, instant: Reader.IInstant): IAutoMovieRigidTransform | null | undefined;
  /**
   * Give the solution of bodies that change together, by the search or from what
   * is known already. The search is called without it.
   */
  solve?(request: IKinematicBinding.ISolve, search: () => IBodySolution | null): IBodySolution | null;
}

/** Companion types of {@link IKinematicBinding}. */
export namespace IKinematicBinding {
  /** Which solve of a performance is asked for. */
  export interface ISolve {
    /** The bodies over their references, or once more with the props that they catch. */
    readonly stage: "reference" | "catch";
    /** Everyone who changes together, in the order of the solution's controls. */
    readonly performers: readonly string[];
  }
}
