/** A heading of a Markdown document. */
export interface IMarkdownHeading {
  /** Number of leading `#` signs. */
  depth: number;

  /** Text without the explicit anchor. */
  title: string;

  /** Explicit anchor, written `{#anchor}` at the end. */
  anchor: string | undefined;
}
