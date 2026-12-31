import type {
  IAutoMovieCompilerLocation,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartRef,
  IAutoMoviePartSeam,
  IAutoMoviePartSeamPolicy,
  IAutoMoviePartUse,
} from "@automovie/interface";

/**
 * Pure declaration constructors for reusable rigid and articulated parts.
 *
 * Every function constructs plain immutable data without evaluating geometry,
 * mass, clearances or placements.
 */
export namespace AutoMovieArchetypePart {
  /** Declare a primitive solid or drawn-only leaf part with local ports. */
  export function leaf(
    input: Omit<IAutoMoviePartLeaf, "type">,
  ): IAutoMoviePartLeaf {
    return {
      ...input,
      type: "leaf",
    };
  }

  /** Declare an empty coordinate frame with local ports and optional sites. */
  export function frame(
    ports: IAutoMoviePartFrameOnly["ports"],
    sites?: IAutoMoviePartFrameOnly["sites"],
  ): IAutoMoviePartFrameOnly {
    return sites !== undefined
      ? { type: "frame", ports, sites }
      : { type: "frame", ports };
  }

  /** Declare an imported part binding local ports to links of a decoded source. */
  export function supplied(
    input: Omit<IAutoMoviePartImport, "type">,
  ): IAutoMoviePartImport {
    return {
      ...input,
      type: "import",
    };
  }

  /** Instantiate an inline part or registered part-model reference with optional overrides. */
  export function use(
    part: IAutoMoviePartUse["part"],
    options?: Omit<IAutoMoviePartUse, "part">,
  ): IAutoMoviePartUse {
    return options !== undefined ? { ...options, part } : { part };
  }

  /**
   * Stand one use in several keyed copies.
   *
   * The given use stays as it was. The copies replace any that it had, so to repeat what is
   * repeated already, put it into an assembly and repeat that.
   */
  export function repeat(
    use: IAutoMoviePartUse,
    copies: readonly IAutoMoviePartCopy[],
  ): IAutoMoviePartUse {
    return { ...use, copies };
  }

  /** Address one named export on a direct child occurrence, optionally scoped by copy key. */
  export function ref(
    use: string,
    name: string,
    key?: string,
  ): IAutoMoviePartRef {
    return key !== undefined ? { use, name, key } : { use, name };
  }

  /** Declare a permanent rigid join aligning two ports with zero relative motion. */
  export function fixed(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
  ): IAutoMoviePartFixed {
    return { type: "fixed", from, to };
  }

  /**
   * Declare a rotational hinge about port `+Y` with limits in degrees or `"endless"`.
   */
  export function hinge(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
    range: IAutoMoviePartAxis["range"],
    options?: Pick<IAutoMoviePartAxis, "home" | "drive" | "stops" | "when">,
  ): IAutoMoviePartAxis {
    return options !== undefined
      ? { ...options, type: "hinge", from, to, range }
      : { type: "hinge", from, to, range };
  }

  /**
   * Declare a linear slide along port `+Y` with finite closed limits in metres.
   */
  export function slide(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
    range: Exclude<IAutoMoviePartAxis["range"], "endless">,
    options?: Pick<IAutoMoviePartAxis, "home" | "drive" | "stops" | "when">,
  ): IAutoMoviePartAxis {
    return options !== undefined
      ? { ...options, type: "slide", from, to, range }
      : { type: "slide", from, to, range };
  }

  /** Compose named child part occurrences, structural joins and explicit public exports. */
  export function assemble(
    input: Omit<IAutoMoviePartAssembly, "type">,
  ): IAutoMoviePartAssembly {
    return {
      ...input,
      type: "assembly",
    };
  }

  /** Declare a visual surface-join request between two exported boundaries. */
  export function seam(
    a: IAutoMoviePartRef,
    b: IAutoMoviePartRef,
    policy: IAutoMoviePartSeamPolicy,
  ): IAutoMoviePartSeam {
    return { a, b, policy };
  }

  /** Register a root part occurrence as a top-level `"part-model"` declaration. */
  export function model(
    id: string,
    root: IAutoMoviePartUse,
    location?: IAutoMovieCompilerLocation,
  ): IAutoMoviePartModel {
    return location !== undefined
      ? { type: "part-model", id, root, location }
      : { type: "part-model", id, root };
  }
}
