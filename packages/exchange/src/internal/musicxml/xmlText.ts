import type { IXmlElement } from "./IXmlElement";

/** The trimmed text of the first child with a name, or null without one. */
export function xmlText(element: IXmlElement, name: string): string | null {
  return (
    element.children
      .find((child: IXmlElement): boolean => child.name === name)
      ?.text.trim() ?? null
  );
}
