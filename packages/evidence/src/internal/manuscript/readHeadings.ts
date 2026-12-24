import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";

import type { IMarkdownHeading } from "./IMarkdownHeading";

/**
 * Read a document's own headings in order.
 *
 * Comments, code blocks and quoted or listed headings are no structure. The
 * parser drops a leading byte order mark as the checker does.
 */
export function readHeadings(markdown: string): IMarkdownHeading[] {
  return fromMarkdown(markdown).children.flatMap(
    (node): IMarkdownHeading[] => {
      if (node.type !== "heading") return [];
      const text: string = toString(node, { includeHtml: false }).trim();
      const match: RegExpExecArray | null =
        /^(.*?)\s*\{#([^\s{}#]+)\}$/su.exec(text);
      return [
        {
          depth: node.depth,
          title: match?.[1] ?? text,
          anchor: match?.[2],
        },
      ];
    },
  );
}
