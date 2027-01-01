import type {
  IAutoMovieErrorBase,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
  IAutoMoviePartFrame,
} from "@automovie/interface";

type Products = IAutoMovieModelProducts;
type StatedRig = IAutoMovieModelProducts.IStatedRig;

/**
 * All that a production sees of one thing, metres, degrees and kilograms.
 *
 * A product that a fault leaves out is `null`, and the others keep what was built.
 */
export interface IPartProducts {
  readonly bounds: IPartProducts.IBounds | null;

  /** Colliders by part id. */
  readonly solids: Products["solids"] | null;

  /** Frames of the public ports by name. Empty for a model, which has none. */
  readonly ports: Readonly<Record<string, IAutoMoviePartFrame>> | null;

  /** Places of use. A joint is a control, and no place. */
  readonly sites: Products["affordances"] | null;

  /** Coordinates of the public controls by name. */
  readonly controls: Readonly<Record<string, number>> | null;

  readonly joints: Products["joints"] | null;
  readonly couplings: StatedRig["couplings"] | null;
  readonly symmetries: StatedRig["symmetries"] | null;

  /** Relations of the rig with their required gaps, or those of an older model declaration. */
  readonly relations: StatedRig["relations"] | IAutoMovieModelDeclaration["relations"] | null;

  /** Resolved allowance fits with their overlap findings. */
  readonly fits: Products["fits"] | null;

  /** Bound relations with their sampled gaps and findings. */
  readonly boundRelations: Products["relations"] | null;

  /** Named contact points and unit outward normals at rest. */
  readonly contacts: Products["contacts"] | null;

  /** What else is stated for the rig, such as its channels and coordinates. */
  readonly rig: Omit<StatedRig, "couplings" | "symmetries" | "relations"> | null;

  /** Whole mass with its centre and inertia. */
  readonly weight: Products["properties"];

  /** Mass of each part. */
  readonly masses: Products["masses"] | null;

  /** Color, roughness and opacity of each drawn part. */
  readonly looks: Readonly<Record<string, IPartProducts.ILook>> | null;

  /** How each soft part gives way. */
  readonly yields: Products["yields"] | null;

  readonly lines: Products["lines"] | null;
  readonly drag: Products["drag"];
  readonly restitution: Products["restitution"];
  readonly outcome: Products["outcome"];
  readonly fractures: Products["fractures"] | null;

  /** Limits that the author states on sizes, by the place of the draw that states them. */
  readonly limits: Readonly<Record<string, unknown>>;

  /** Values that the draw decided. */
  readonly dimensions: Products["dimensions"] | null;

  readonly errors: readonly IPartProducts.IFinding[];
  readonly warnings: readonly IPartProducts.IFinding[];

  /** Observations that this declaration cannot make through the public part API. */
  readonly unavailable: readonly IPartProducts.Unavailable[];
}

export namespace IPartProducts {
  export interface IBounds extends IAutoMovieModelProducts.IExtent {
    /** Length along each axis. */
    readonly size: IAutoMovieModelProducts.IExtent["min"];
  }

  export interface ILook {
    readonly color: string | null;
    readonly roughness: number | null;
    readonly opacity: number | null;
  }

  /** What makes two findings the same, beside their order. */
  export type IFinding = Pick<IAutoMovieErrorBase, "kind" | "path" | "value" | "reason">;

  /** A product that a declaration kind does not expose, or that failed before it could be read. */
  export type Unavailable = "ports" | "controls" | "fits" | "boundRelations";
}
