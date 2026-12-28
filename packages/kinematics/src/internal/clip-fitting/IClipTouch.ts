import type {
  IAutoMovieClipContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IClipSpot } from "./IClipSpot";

/** An entry of the map for a touch, with numbers in place of names. */
export interface IClipTouch {
  /** The entry. */
  readonly entry: IAutoMovieClipContact;

  /** What touches in the recording. */
  readonly point: IClipSpot;

  /** What bears it there. */
  readonly support: IClipSpot;

  /** Admitted indices retained when the contact came from a mapping. */
  readonly siteIndex?: number;
  readonly endIndex?: number;

  /** Id of the site that touches on the rig. */
  readonly site: string;

  /** Number of the link that carries this site. */
  readonly link: number;

  /** The site in that link. */
  readonly frame: IAutoMovieRigidTransform;

  /** Length of the rig's chain over that of the recording. */
  readonly ratio: number;
}
