/**
 * Writes positions into a source that belongs to a production.
 *
 * @param file The source's absolute path.
 * @param read Gives the source as its author wrote it. It is called only for a
 *   file that can take positions.
 * @returns The source with its positions, or undefined when it gets none.
 */
export type ISourcePositions = (
  file: string,
  read: () => string,
) => string | undefined;
