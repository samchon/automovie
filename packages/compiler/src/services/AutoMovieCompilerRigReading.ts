import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Make the rig of a body from a declaration of the module. */
export namespace AutoMovieCompilerRigReading {
  /** What is asked. */
  export interface IProps {
    /** Where the rigs that were made are recorded. */
    readonly records: IAutoMovieCompilerRecords;
  }

  /** The installed reading. */
  export type IRead = (
    context: IAutoMovieCompilerQueryContext,
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig>;

  /**
   * Register the reading and return the function that reads one declaration.
   *
   * A declared rig is returned as it is. A model gives a link for its root and for
   * each of its joints, and its sites, solids and masses under their own names. A node
   * that no joint moves rides on the link before it. An environment gives one link
   * that never moves, with a solid for each thing that is met and a site for each
   * named place. Any other declaration gives the rig that the package which owns it
   * makes.
   *
   * Nothing is guessed. What a declaration does not state is absent in the rig,
   * and what the rig cannot carry is named in a warning beside it. It fails with
   * `reference` for a name that is not declared and with `unsupported` for a
   * declaration without a rig.
   *
   * One rig is made for each declaration, whatever the number of bodies that name
   * it, and an edit that leaves the rig equal reaches no reader. The cost grows
   * with the nodes and the solids.
   */
  export function install(props: IProps): IRead {
    // @todo Read the declaration through the products of its own package and write
    // them as links, joints, sites and solids. Every staging that names a model, a
    // figure or an environment as a body needs it.
    return (_context, reference) => AutoMovieGeometryRefusalOperations.unwritten("AutoMovieCompilerRigReading.install", { ...props, reference });
  }
}
