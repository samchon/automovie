import type { IMusicXmlPart } from "./IMusicXmlPart";
import type { IXmlElement } from "./IXmlElement";
import { xmlChildren } from "./xmlChildren";

/**
 * List the parts of a score with their measures.
 *
 * A timewise document nests parts in measures. Its parts follow the part list,
 * and each takes its own content of every measure.
 *
 * @reference W3C MusicXML 4.0, elements `score-partwise` and `score-timewise`
 * @throws {Error} On another root, or a part without an entry in the list of a
 *   timewise document.
 */
export function listMusicXmlParts(root: IXmlElement): IMusicXmlPart[] {
  const declared: IXmlElement[] = xmlChildren(root, "part-list").flatMap(
    (list: IXmlElement): IXmlElement[] => xmlChildren(list, "score-part"),
  );
  if (root.name === "score-partwise")
    return xmlChildren(root, "part").map(
      (part: IXmlElement): IMusicXmlPart => ({
        declaration:
          declared.find(
            ({ attributes }: IXmlElement): boolean =>
              attributes.id === part.attributes.id,
          ) ?? null,
        measures: xmlChildren(part, "measure"),
      }),
    );
  if (root.name !== "score-timewise")
    throw new Error(
      `Cannot read a <${root.name}> document; a MusicXML score is <score-partwise> or <score-timewise>.`,
    );
  const measures: IXmlElement[] = xmlChildren(root, "measure");
  const ids: Set<string | undefined> = new Set(
    declared.map(({ attributes }: IXmlElement): string | undefined => attributes.id),
  );
  for (const measure of measures)
    for (const { attributes } of xmlChildren(measure, "part"))
      if (!ids.has(attributes.id))
        throw new Error(
          `The part "${attributes.id}" is not in the part list of this timewise score.`,
        );
  return declared.map(
    (declaration: IXmlElement): IMusicXmlPart => ({
      declaration,
      measures: measures.map(
        (measure: IXmlElement): IXmlElement => ({
          ...measure,
          children: xmlChildren(measure, "part")
            .filter(
              ({ attributes }: IXmlElement): boolean =>
                attributes.id === declaration.attributes.id,
            )
            .flatMap(({ children }: IXmlElement): readonly IXmlElement[] => children),
        }),
      ),
    }),
  );
}
