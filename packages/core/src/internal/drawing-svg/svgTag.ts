import type { SvgAttribute } from "./SvgAttribute";
import { escapeXml } from "./escapeXml";

/*
 * One element: indented and self-closing, or an unindented opening tag.
 */
export function svgTag(
  name: string,
  attributes: readonly SvgAttribute[],
  selfClosing: boolean = true,
): string {
  const written: string = attributes
    .map(([key, value]: SvgAttribute): string => `${key}="${escapeXml(value)}"`)
    .join(" ");
  return selfClosing ? `  <${name} ${written} />` : `<${name} ${written}>`;
}
