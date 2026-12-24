import type { IMusicXmlPart } from "./IMusicXmlPart";
import type { IXmlElement } from "./IXmlElement";
import { xmlChildren } from "./xmlChildren";

/**
 * List the parts of a score with their measures.
 *
 * A timewise document nests parts in measures. Its parts follow the part list, then
 * come those that the list lacks, and each takes its own content of every measure.
 *
 * @reference W3C MusicXML 4.0, elements `score-partwise` and `score-timewise`
 * @throws {Error} On another root.
 */
export function listMusicXmlParts(root: IXmlElement): IMusicXmlPart[] {
  const declared: IXmlElement[] = xmlChildren(root, "part-list").flatMap(
    (list: IXmlElement): IXmlElement[] => xmlChildren(list, "score-part"),
  );
  if (root.name === "score-partwise")
    return xmlChildren(root, "part").map(
      (part: IXmlElement): IMusicXmlPart => ({
        declaration: declarationOf(part.attributes.id),
        measures: xmlChildren(part, "measure"),
      }),
    );
  if (root.name !== "score-timewise")
    throw new Error(
      `Cannot read a <${root.name}> document; a MusicXML score is <score-partwise> or <score-timewise>.`,
    );
  const measures: IXmlElement[] = xmlChildren(root, "measure");
  const ids: Set<string | undefined> = new Set(
    [
      ...declared,
      ...measures.flatMap((measure: IXmlElement): IXmlElement[] =>
        xmlChildren(measure, "part"),
      ),
    ].map(({ attributes }: IXmlElement): string | undefined => attributes.id),
  );
  return [...ids].map(
    (id: string | undefined): IMusicXmlPart => ({
      declaration: declarationOf(id),
      measures: measures.map(
        (measure: IXmlElement): IXmlElement => ({
          ...measure,
          children: xmlChildren(measure, "part")
            .filter(({ attributes }: IXmlElement): boolean => attributes.id === id)
            .flatMap(({ children }: IXmlElement): readonly IXmlElement[] => children),
        }),
      ),
    }),
  );

  function declarationOf(id: string | undefined): IXmlElement | null {
    return (
      declared.find(
        ({ attributes }: IXmlElement): boolean => attributes.id === id,
      ) ?? null
    );
  }
}
