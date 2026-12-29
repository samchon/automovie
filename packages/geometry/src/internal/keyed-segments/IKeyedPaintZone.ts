import type { IAutoMovieColor } from "@automovie/interface";

/** A paint zone attached to one extrusion side face by segment key. */
export interface IKeyedPaintZone {
  /** Paint zone identifier. */
  readonly id: string;
  /** Key of the outline segment whose extruded face carries this zone. */
  readonly segment: string;
  /** Optional material identifier override. */
  readonly material?: string;
  /** Optional flat sRGB colour override. */
  readonly color?: IAutoMovieColor;
}
