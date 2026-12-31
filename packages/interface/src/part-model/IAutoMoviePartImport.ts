import type { IAutoMovieSuppliedModel } from "../model/IAutoMovieSuppliedModel";
import type { IAutoMoviePartBoundary } from "./IAutoMoviePartBoundary";
import type { IAutoMoviePartPort } from "./IAutoMoviePartPort";
import type { IAutoMoviePartSurface } from "./IAutoMoviePartSurface";

/**
 * Part backed by a pre-decoded supplied asset or rig.
 *
 * Binds local port frames and optional sites or controls to named links or joints
 * of the supplied source without file I/O in the declaration layer.
 */
export interface IAutoMoviePartImport {
  readonly type: "import";

  /** Decoded supplied asset or rig backing this imported part. */
  readonly source: IAutoMovieSuppliedModel;

  /** Local ports bound to named links of `source`, keyed by local port name. */
  readonly ports: Readonly<Record<string, IAutoMoviePartImport.IPort>>;

  /** Optional usable sites bound to named links of `source`. */
  readonly sites?: Readonly<Record<string, IAutoMoviePartImport.ISite>>;

  /** Optional exposed controls bound to named joints and axes of `source`. */
  readonly controls?: Readonly<Record<string, IAutoMoviePartImport.IControl>>;

  /** Optional exportable visual boundaries bound to named links and features of `source`. */
  readonly boundaries?: Readonly<Record<string, IAutoMoviePartImport.IBoundary>>;
}

export namespace IAutoMoviePartImport {
  /** Port bound to a named link on an imported source. */
  export interface IPort extends IAutoMoviePartPort {
    /** Link identifier in the supplied asset or rig carrying this port. */
    readonly link: string;
  }

  /** Site bound to a named link on an imported source. */
  export interface ISite extends IAutoMoviePartSurface {
    /** Link identifier in the supplied asset or rig carrying this site. */
    readonly link: string;
  }

  /** Control mapped to a joint and optional axis on an imported source. */
  export interface IControl {
    /** Joint identifier in the supplied source. */
    readonly joint: string;

    /**
     * Coordinate of `joint` that the control sets.
     *
     * A ball needs `"x"`, `"y"` or `"twist"`, and a joint of several axes needs the id of one
     * of them. Absent there, the control is left out with a finding. A joint of one axis may
     * omit it.
     */
    readonly axis?: string;
  }

  /** Visual boundary bound to a named link and source feature on an imported asset. */
  export interface IBoundary extends IAutoMoviePartBoundary {
    /** Link identifier in the supplied asset carrying this visual boundary. */
    readonly link: string;
  }
}
