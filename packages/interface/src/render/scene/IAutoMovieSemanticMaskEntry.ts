import type { IAutoMovieSemanticMaskSlot } from "./IAutoMovieSemanticMaskSlot";

/**
 * One stable semantic entity and its exact mask color, drawable join and
 * hierarchy owner.
 *
 * An entry is addressed in one of two ways: by the scene nodes that draw it
 * ({@link nodes}), or as one member of an instance set or a formation
 * ({@link slot}). What the thing is changes neither, so any thing can have an entry.
 */
export interface IAutoMovieSemanticMaskEntry {
  /**
   * Stable semantic id, of the form `<kind>:<path>`.
   *
   * Examples: `building:tower/unit-a`, `space:tower/level-2`,
   * `opening:tower/door-12`, `node:hero-actor`, `instance-slot:windows#417`.
   */
  id: string;

  /**
   * Family of the thing in the vocabulary of whoever claimed it, such as
   * `building`, `node`, `instance-set` or `garment`. A free label: no program
   * reads it to find or colour the thing.
   */
  kind: string;

  /**
   * The open architectural word the design used (`storey`, `room`, `door`), or
   * `null` for a kind that carries none.
   */
  label: string | null;

  /**
   * Exact opaque `#RRGGBB` colour, uppercase hexadecimal.
   *
   * @pattern ^#[0-9A-F]{6}$
   */
  color: string;

  /** Semantic id of the owning entity, or `null` for a root. */
  owner: string | null;

  /**
   * Scene node ids that draw this entity, ascending.
   *
   * This joins the semantic graph to the built scene: staged roots match
   * initial design-node order and other roots match names, then each mesh
   * inherits its nearest claimed ancestor's colour. An instance set lists the
   * group its batches are drawn under. The mask pass needs no architectural
   * geometry rules.
   */
  nodes: string[];

  /**
   * Instance set or formation and zero-based slot this entry is one member of, or
   * `null` for an entry its own nodes draw. A member's {@link owner} is the entry
   * of its set.
   */
  slot: IAutoMovieSemanticMaskSlot | null;
}
