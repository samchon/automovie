import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "../internal/rig-reading/IDeclarationKey";
import type { IMadeRig } from "../internal/rig-reading/IMadeRig";
import { distinctFindings } from "../internal/rig-reading/distinctFindings";
import { errorsOf } from "../internal/rig-reading/errorsOf";
import { layDrawn } from "../internal/rig-reading/layDrawn";
import { readDrawn } from "../internal/rig-reading/readDrawn";
import { readRig } from "../internal/rig-reading/readRig";
import { rigAnswer } from "../internal/rig-reading/rigAnswer";

/** Make the rig of a body from a declaration of the module. */
export namespace AutoMovieCompilerRigReading {
  /** What is asked. */
  export interface IProps {
    /** Where the rigs that were made are recorded. */
    readonly records: IAutoMovieCompilerRecords;
  }

  /** Options controlling optional rig materialization. */
  export interface IOptions {
    /**
     * Whether to measure how far each link is drawn outside its solids by
     * reading the model scene. Absent or `true` measures drawn offsets; `false`
     * skips scene tessellation when drawn clearance is not read.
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
   * A declared rig is returned as it is. A model gives a link for its root and for
   * each of its joints, and its sites, solids and masses under their own names. A node
   * that no joint moves rides on the link before it. An environment gives one link
   * that never moves, with a solid for each thing that is met and a site for each
   * named place. Any other declaration gives the rig that the package which owns it
   * makes.
   *
   * Nothing is guessed. What a declaration does not state is absent in the rig,
   * and what the rig cannot carry is named in a warning beside it. A fault of the
   * declaration is named in an error, and the rig comes all the same: what cannot be
   * read is left out, and a stated range ends where the measured one does. What
   * the queries of its family warn of is told beside it. There is no rig only for a name
   * that is not declared, for a declaration that is no body, such as a garment that is not
   * sewn, and for one that its own family cannot make.
   *
   * One rig is made for each declaration, whatever the number of bodies that name
   * it, and an edit that leaves the rig equal reaches no reader. Drawn surface offsets
   * are materialized lazily only when requested (`options.drawn !== false`). The cost
   * grows with the nodes and the solids.
   */
  export function install(props: IProps): IRead {
    // The place that names the declaration is no part of the key, so all uses share one record.
    const identity = (key: IDeclarationKey): string => JSON.stringify([
      key.target,
      key.id,
      key.scope ?? [],
    ]);
    const read = props.records.record({
      name: "rigReading.rig",
      identity,
      compute: readRig,
    });
    // The drawing changes without the rig, so what is measured on it has a record of its own.
    const drawn = props.records.record({
      name: "rigReading.drawn",
      identity,
      compute: (context, key: IDeclarationKey) =>
        readDrawn(context, key, read(context, key).value),
    });
    // Keep the merged rig without `location` so downstream admission receives a kept handle.
    const withDrawn = props.records.record({
      name: "rigReading.withDrawn",
      identity,
      compute: (context, key: IDeclarationKey): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
        const made = read(context, key);
        if (made.value === null)
          return { success: false, value: null, errors: errorsOf(made), warnings: made.warnings ?? [] };
        const far = drawn(context, key);
        return rigAnswer(
          {
            ...made.value,
            links: layDrawn(made.value.links, far.value),
          },
          distinctFindings([...errorsOf(made), ...errorsOf(far)]),
          made.warnings ?? [],
        );
      },
    });
    return (context, { target, id, scope, location }, options) => {
      const key: IDeclarationKey = {
        target,
        id,
        ...(scope === undefined ? {} : { scope }),
      };
      let base = options?.drawn === false
        ? read(context, key)
        : withDrawn(context, key);
      // A rig declaring self-clearance relations (`apart`/`inside`) reads `link.drawn`
      // even when the staging itself has `clearance: null`.
      if (
        options?.drawn === false &&
        base.value !== null &&
        (base.value.relations?.length ?? 0) > 0
      )
        base = withDrawn(context, key);
      if (base.value === null)
        return { success: false, value: null, errors: errorsOf(base), warnings: base.warnings ?? [] };
      if (location === undefined) return base;
      return rigAnswer(
        { ...base.value, location },
        errorsOf(base),
        base.warnings ?? [],
      );
    };
  }
}
