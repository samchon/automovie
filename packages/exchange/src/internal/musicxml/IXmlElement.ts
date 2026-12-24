/** One XML element with its text. */
export interface IXmlElement {
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly IXmlElement[];
  readonly text: string;
}
