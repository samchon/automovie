/**
 * What an author or an importer calls an {@link IAutoMovieNode}, such as a bone
 * or a camera. A free label: no reader branches on it, and what a node carries
 * is its `mesh`, `camera`, `light` and `skin`.
 *
 * @todo Waits for the engine's scene lowering to stop writing a kind. The label
 *   then goes, since a node needs none.
 */
export type AutoMovieNodeKind = string;
