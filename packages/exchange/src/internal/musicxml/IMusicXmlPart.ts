import type { IXmlElement } from "./IXmlElement";

/** One part with its measures, whichever way the document nests them. */
export interface IMusicXmlPart {
  /** Its entry in the part list; null when the list lacks it. */
  readonly declaration: IXmlElement | null;

  /** Its measures in order. */
  readonly measures: readonly IXmlElement[];
}
