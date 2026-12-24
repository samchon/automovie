import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "../internal/rig-reading/IDeclarationKey";
import { layDrawn } from "../internal/rig-reading/layDrawn";
import { readDrawn } from "../internal/rig-reading/readDrawn";
import { readRig } from "../internal/rig-reading/readRig";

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
    // The place that names the declaration is no part of the key, so all uses share one record.
    const identity = (key: IDeclarationKey): string => JSON.stringify([key.target, key.id, key.scope ?? []]);
    const read = props.records.record({ name: "rigReading.rig", identity, compute: readRig });
    // The drawing changes without the rig, so what is measured on it has a record of its own.
    const drawn = props.records.record({
      name: "rigReading.drawn",
      identity,
      compute: (context, key: IDeclarationKey) => readDrawn(context, key, read(context, key)),
    });
    return (context, { target, id, scope, location }) => {
      const key: IDeclarationKey = { target, id, ...(scope === undefined ? {} : { scope }) };
      const result = read(context, key);
      if (!result.success) return result;
      const far = drawn(context, key);
      if (!far.success) return far;
      return { ...result, value: { ...result.value, links: layDrawn(result.value.links, far.value), location } };
    };
  }
}
