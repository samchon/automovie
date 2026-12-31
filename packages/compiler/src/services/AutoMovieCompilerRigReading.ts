import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDrawnReader } from "../internal/rig-reading/IDrawnReader";
import type { IRigReader } from "../internal/rig-reading/IRigReader";
import { installRigReading } from "../internal/rig-reading/installRigReading";

/** Make the rig of a body from a declaration of the module through registered readers. */
export namespace AutoMovieCompilerRigReading {
  /** What is asked. */
  export interface IProps {
    /** Where the rigs that were made are recorded. */
    readonly records: IAutoMovieCompilerRecords;

    /** Admit the requested rig, including measured offsets when requested. */
    readonly admit?: (
      context: IAutoMovieCompilerQueryContext,
      rig: IAutoMovieRig,
    ) => IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null>;

    /**
     * Owner-registered rig readers keyed by declaration kind. Absent, only declared
     * `rig` nodes are read directly.
     */
    readonly readers?: {
      readonly [Target in IAutoMovieDeclaration["type"]]?: IRigReader<Target>;
    };

    /**
     * Optional resolver for custom declaration kinds not listed in `readers`.
     */
    readonly resolveReader?: IResolveReader;

    /**
     * Owner-registered drawn-offset readers keyed by declaration kind. Absent,
     * drawn surface offsets default to `{}`.
     */
    readonly drawn?: {
      readonly [Target in IAutoMovieDeclaration["type"]]?: IDrawnReader<Target>;
    };
  }

  /** Resolve a rig reader for a declaration kind not listed in `readers`. */
  export type IResolveReader = (target: string) => IRigReader | undefined;

  /** Options controlling optional rig materialization. */
  export interface IOptions {
    /**
     * Whether to measure how far each link is drawn outside its solids by
     * reading the registered drawn-offset reader. Absent or `true` measures
     * drawn offsets; `false` skips drawn-offset reads when drawn clearance is
     * not requested.
     */
    readonly drawn?: boolean;
  }

  /** The installed reading. */
  export type IRead = (
    context: IAutoMovieCompilerQueryContext,
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    options?: IOptions,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;

  /**
   * Register the reading and return the function that reads one declaration.
   *
   * A declared `rig` node is returned as declared after admission. Every other
   * declaration kind is delegated to the owner-registered reader supplied in
   * `props.readers` (or `props.resolveReader`), and its drawn surface offsets
   * are delegated to `props.drawn`. Domain geometry and physics calculations
   * (cord mechanics, sheet meshing, cloth properties, link inertia, rolling
   * treads) belong to `@automovie/geometry` and `@automovie/physics` under
   * their respective package contracts.
   *
   * Nothing is guessed. What a declaration does not state is absent in the rig,
   * and what the rig cannot carry is named in a warning beside it. A fault of the
   * declaration is named in an error, and the rig comes all the same: what cannot be
   * read is left out, and a stated range ends where the measured one does.
   *
   * One rig is made for each declaration, whatever the number of bodies that name
   * it, and an edit that leaves the rig equal reaches no reader. Drawn surface offsets
   * are materialized lazily only when requested (`options.drawn !== false`).
   */
  export function install(props: IProps): IRead {
    const { admit, ...sources } = props;
    return installRigReading(sources, admit).rig;
  }
}
