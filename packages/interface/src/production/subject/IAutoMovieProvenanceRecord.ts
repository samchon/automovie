/**
 * Where one thing of a production came from: a drawing, a reading of it, a
 * decision, a rejected alternative, a mesh, a costume or a render.
 *
 * A record names what the thing was made from, by whom and when, so a reader can
 * follow any artifact back to its sources and see which artifacts a changed
 * source leaves out of date. It is evidence only: no record becomes geometry,
 * and nothing here is one kind of work.
 *
 * The entity, its derivation, its alternatives and its agent follow the core
 * terms of the W3C provenance model.
 *
 * @reference {W3C, "PROV-DM: The PROV Data Model", 2013, sections 5.1, 5.2 and
 *   5.5.}
 */
export interface IAutoMovieProvenanceRecord {
  /**
   * Non-blank identity of the thing, unique among the records of a production.
   * It may be an identity another graph owns, such as an element or an asset.
   */
  id: string;

  /**
   * What the author calls the thing, such as a floor plan, a revision or a
   * quantity. No program reads it.
   */
  kind: string;

  /**
   * SHA-256 of the thing's own bytes, `sha256:` and 64 lowercase hex digits, or
   * `null` for a thing without bytes, such as a decision.
   *
   * @pattern ^sha256:[0-9a-f]{64}$
   */
  digest: string | null;

  /** What the thing was made from; empty for an original. */
  inputs: readonly IAutoMovieProvenanceRecord.IInput[];

  /**
   * Ids of the records this one stands beside as another answer to the same
   * question, such as a rejected design or a competing reading. Empty when it
   * has no rival.
   */
  alternatives: readonly string[];

  /** Person, program or solver that made it, or `null` when unknown. */
  author: string | null;

  /** When it was made, as an ISO 8601 instant, or `null` when unknown. */
  time: string | null;

  /** What the author states about it, such as why it was chosen, or `null`. */
  note: string | null;
}

/** Named shapes of `IAutoMovieProvenanceRecord`. */
export namespace IAutoMovieProvenanceRecord {
  /** One source a thing was made from. */
  export interface IInput {
    /** Id of the record of the source. */
    id: string;

    /**
     * The source's digest when it was read, or `null` for a source without
     * bytes. A digest other than the source's current one means that the thing
     * is out of date.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    digest: string | null;

    /**
     * Which part of the source was read, in the source's own terms, such as a
     * page and a rectangle in its pixels, or `null` for the whole.
     */
    part: string | null;
  }
}
