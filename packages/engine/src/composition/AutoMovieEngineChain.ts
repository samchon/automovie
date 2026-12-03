import type {
  IAutoMovieChain,
  IAutoMovieComposition,
} from "@automovie/interface";

import { AutoMovieEngineComposition } from "./AutoMovieEngineComposition";

/**
 * An immutable composition value with fluent combinators, the return type of a
 * production's subject methods: `a.jab().next(a.cross()).with(b.slip())`.
 *
 * `next` appends in sequence (not `then`, which would make every chain a
 * thenable that `await` unwraps) and `with` joins in parallel; each returns a
 * new chain of the same class through {@link derive} and never changes this one,
 * so a chain can be shared and reused. A production subclass adds its own
 * vocabulary methods that call `next` with its subject's intents, so
 * `a.jab().cross()` keeps its vocabulary after every combinator; a subclass
 * whose constructor takes more than the node overrides `derive`. The engine
 * keeps no vocabulary.
 */
export class AutoMovieEngineChain {
  /** Discriminator used when this chain is passed to a composition builder. */
  public get type(): "chain" {
    return "chain";
  }

  /** The composition this chain holds; never reassigned. */
  public readonly node: IAutoMovieComposition;

  /**
   * A chain holding a composition.
   *
   * @param node The node.
   */
  public constructor(node: IAutoMovieComposition) {
    this.node = node;
  }

  /**
   * A chain of one part.
   *
   * @param part An intent, composition or chain.
   * @returns The chain.
   */
  public static of(part: IAutoMovieComposition.IPart): IAutoMovieChain {
    return new AutoMovieEngineChain(AutoMovieEngineComposition.of(part));
  }

  /**
   * This chain followed by parts, flattening a trailing sequence.
   *
   * @param parts The following parts.
   * @returns A new chain of this chain's class.
   */
  public next(...parts: IAutoMovieComposition.IPart[]): this {
    const head: readonly IAutoMovieComposition[] =
      this.node.type === "sequence" ? this.node.parts : [this.node];
    return this.derive({
      type: "sequence",
      parts: [...head, ...parts.map(AutoMovieEngineComposition.of)],
    });
  }

  /**
   * This chain together with parts starting at the same instant.
   *
   * @param parts The parallel parts.
   * @returns A new chain of this chain's class.
   */
  public with(...parts: IAutoMovieComposition.IPart[]): this {
    const head: readonly IAutoMovieComposition[] =
      this.node.type === "parallel" ? this.node.parts : [this.node];
    return this.derive({
      type: "parallel",
      parts: [...head, ...parts.map(AutoMovieEngineComposition.of)],
    });
  }

  /**
   * A new chain of this chain's class holding another node; a subclass whose
   * constructor needs more than the node overrides it.
   *
   * @param node The new node.
   * @returns The new chain.
   */
  protected derive(node: IAutoMovieComposition): this {
    const make: new (node: IAutoMovieComposition) => this = this
      .constructor as new (node: IAutoMovieComposition) => this;
    return new make(node);
  }
}
