import type {
  IAutoMovieModelLine,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Validated assembly line carried through subtree merging until root span emission. */
export interface IPartLineSpec {
  /** Local part identifier of the drawn line mesh. */
  readonly partId: string;

  readonly from: IPartLineSpec.IAnchor;
  readonly to: IPartLineSpec.IAnchor;
  readonly through?: readonly IPartLineSpec.IPass[];
  readonly hangs?: readonly number[];
  readonly radius: number | null;
  readonly section: IAutoMovieModelLine.ISection | null;
  readonly length: number | null;
  readonly matter: IAutoMovieModelLine.IMatter | null;
  readonly deviation?: number;
  readonly path: readonly (string | number)[];
}

export namespace IPartLineSpec {
  /** One line anchor bound to a link and port frame inside a part-model subtree. */
  export interface IAnchor {
    /** Owning link identifier in the subtree. */
    readonly link: string;

    /** Port frame in the owning link's local coordinates. */
    readonly portFrame: IAutoMovieTransform;

    /** Optional offset from the port origin along the port's own axes, in metres. */
    readonly offset?: readonly [number, number, number];

    /** Stable occurrence path carrying this port. */
    readonly occurrence: readonly string[];
  }

  /** One intermediate guide or round support along a part-model line. */
  export interface IPass {
    readonly at: IAnchor;
    readonly round: {
      readonly radius: number;
      readonly clearance?: number;
      readonly axis: IAutoMovieVector3 | null;
      readonly side: IAutoMovieVector3 | null;
      readonly drive?: IAutoMovieModelLine.IDrive;
    } | null;
  }
}
