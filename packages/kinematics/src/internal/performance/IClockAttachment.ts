import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

/** A carried prop's initial placement and the sites the clock measures on it. */
export interface IClockAttachment {
  readonly id: string;
  readonly hold:
    /** The grip site's frame in the prop. */
    | { readonly type: "grip"; readonly subject: string; readonly side: AutoMovieHumanSide; readonly frame: Frame }
    /** The prop's frame in the posed bone. */
    | { readonly type: "worn"; readonly subject: string; readonly bone: AutoMovieHumanoidBone; readonly frame: Frame }
    /** The prop's frame in another prop's site. */
    | { readonly type: "mounted"; readonly prop: string; readonly site: string; readonly frame: Frame }
    /** A seat fitted to its wearer after the clock. */
    | { readonly type: "fitted" };
  readonly sites: readonly {
    readonly id: string;
    readonly frame: Frame;
    readonly aperture?: number;
    readonly rides?: string;
  }[];
}
