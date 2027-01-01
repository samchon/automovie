/** Optional internal work-boundary observer for part-model assembly. */
export interface IAssemblePartModelObserver {
  /** One materialized child row copied into its parent table. */
  onRowCopy?(): void;
  /** One line finalized through the line index. */
  onLineIndex?(): void;
  /** The lazy look part/material index is built. */
  onLookIndex?(): void;
  /** The local joint index is built for guides or locally declared bands. */
  onGuideIndex?(): void;
  /** Aimed assembly frames compute their local link frames. */
  onAimedFrame?(): void;
}
