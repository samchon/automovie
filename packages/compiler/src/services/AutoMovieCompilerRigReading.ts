import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "../internal/rig-reading/IDeclarationKey";
import type { IDrawnReader } from "../internal/rig-reading/IDrawnReader";
import type { IMadeRig } from "../internal/rig-reading/IMadeRig";
import type { IRigReader } from "../internal/rig-reading/IRigReader";
import { distinctFindings } from "../internal/rig-reading/distinctFindings";
import { errorsOf } from "../internal/rig-reading/errorsOf";
import { layDrawn } from "../internal/rig-reading/layDrawn";
import { readDrawn } from "../internal/rig-reading/readDrawn";
import { readRig } from "../internal/rig-reading/readRig";
import { rigAnswer } from "../internal/rig-reading/rigAnswer";

/** Make the rig of a body from a declaration of the module through registered readers. */
export namespace AutoMovieCompilerRigReading {
  /** What is asked. */
  export interface IProps {
    /** Where the rigs that were made are recorded. */
    readonly records: IAutoMovieCompilerRecords;

    /** Admission shared with requests that later name links of this same rig. */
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
    const readers = props.readers ?? {};
    const drawnReaders = props.drawn ?? {};
    // The place that names the declaration is no part of the key, so all uses share one record.
    const identity = (key: IDeclarationKey): string => JSON.stringify([
      key.target,
      key.id,
      key.scope ?? [],
    ]);
    const read = props.records.record({
      name: "rigReading.rig",
      identity,
      compute: (context, key: IDeclarationKey) =>
        readRig(context, key, {
          readers,
          admit: props.admit,
          resolveReader: props.resolveReader,
        }),
    });
    // The drawing changes without the rig, so what is measured on it has a record of its own.
    const drawn = props.records.record({
      name: "rigReading.drawn",
      identity,
      compute: (context, key: IDeclarationKey) =>
        readDrawn(context, key, read(context, key).value, drawnReaders),
    });
    // Keep the merged rig without `location` so downstream admission receives a kept handle.
    const withDrawn = props.records.record({
      name: "rigReading.withDrawn",
      identity,
      compute: (
        context,
        key: IDeclarationKey
      ): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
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
          far.warnings?.length
            ? distinctFindings([...(made.warnings ?? []), ...far.warnings])
            : (made.warnings ?? []),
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
