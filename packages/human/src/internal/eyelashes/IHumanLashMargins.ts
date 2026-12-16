import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashMargin } from "./IHumanLashMargin";

/** Both eyes' recovered margins, or why each could not be recovered. */
export interface IHumanLashMargins {
  /** The left eye. */
  left: IHumanLashMargins.ISide;

  /** The right eye. */
  right: IHumanLashMargins.ISide;
}
export namespace IHumanLashMargins {
  /** One eye's margins, or its located faults. */
  export type ISide = ISuccess | IFailure;

  /** Both lids' margins. */
  export interface ISuccess {
    success: true;

    /** The upper lid. */
    upper: IHumanLashMargin;

    /** The lower lid. */
    lower: IHumanLashMargin;
  }

  /** The faults that leave the eye without margins, in recovery order. */
  export interface IFailure {
    success: false;

    /** At least one fault. */
    diagnostics: IHumanLashDiagnostic[];
  }
}
