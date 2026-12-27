import { SaxesParser } from "saxes";

import type { IXmlElement } from "./IXmlElement";

/** Parse the document into elements; saxes throws on malformed XML. */
export function parseXml(text: string): IXmlElement {
  const parser: SaxesParser = new SaxesParser();
  const stack: IDraft[] = [];
  let root: IDraft | undefined;
  parser.on("opentag", (tag): void => {
    const element: IDraft = {
      name: tag.name,
      attributes: { ...(tag.attributes as Record<string, string>) },
      children: [],
      text: "",
    };
    if (stack.length === 0) root = element;
    else stack[stack.length - 1]!.children.push(element);
    stack.push(element);
  });
  parser.on("text", append);
  parser.on("cdata", append);
  parser.on("closetag", (): void => {
    stack.pop();
  });
  parser.write(text).close();
  if (root === undefined)
    throw new Error("The MusicXML document has no root element.");
  return root;

  /** Adds character data, in a CDATA section or not, to the open element. */
  function append(chunk: string): void {
    const top: IDraft | undefined = stack[stack.length - 1];
    if (top !== undefined) top.text += chunk;
  }
}

/** An element whose content is still being read. */
interface IDraft extends IXmlElement {
  readonly children: IDraft[];
  text: string;
}
