
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import type { AutoMovieSolidChartVector4 } from "../../geometry/solid/AutoMovieSolidChartVector4";

/** Data and callback contracts shared by the SolidIntersectionWalk operations. */
export namespace ISolidIntersectionWalk {
  /** A walked reference law and the original starting preimages. */
  export interface IWalk {
    /** The original reference-guide law used for requested arc parameterization. */
    law: IAutoMovieSolidTraceLaw.ILaw;

    /** `[s, phi, y, theta]` at `t = 0`. */
    x: AutoMovieSolidChartVector4;

    /** The host face at `t = 0`. */
    face: number;
  }
}
