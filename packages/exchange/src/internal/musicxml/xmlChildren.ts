import type { IXmlElement } from "./IXmlElement";

/** The children of an element with a name. */
export function xmlChildren(
  element: IXmlElement,
  name: string,
): IXmlElement[] {
  return element.children.filter(
    (child: IXmlElement): boolean => child.name === name,
  );
}
