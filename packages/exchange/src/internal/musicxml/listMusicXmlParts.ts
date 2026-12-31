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
  const declaredById: Map<string | undefined, IXmlElement> = new Map();
  for (let i: number = 0; i < declared.length; ++i) {
    const entry: IXmlElement = declared[i]!;
    const id: string | undefined = entry.attributes.id;
    if (!declaredById.has(id)) declaredById.set(id, entry);
  }
  if (root.name === "score-partwise")
    return xmlChildren(root, "part").map(
      (part: IXmlElement): IMusicXmlPart => ({
        declaration: declaredById.get(part.attributes.id) ?? null,
        measures: xmlChildren(part, "measure"),
      }),
    );
  if (root.name !== "score-timewise")
    throw new Error(
      `Cannot read a <${root.name}> document; a MusicXML score is <score-partwise> or <score-timewise>.`,
    );
  const measures: IXmlElement[] = xmlChildren(root, "measure");
  const ids: Set<string | undefined> = new Set();
  for (let i: number = 0; i < declared.length; ++i)
    ids.add(declared[i]!.attributes.id);
  const childrenByMeasure: Map<string | undefined, IXmlElement[]>[] =
    new Array(measures.length);
  for (let m: number = 0; m < measures.length; ++m) {
    const byId: Map<string | undefined, IXmlElement[]> = new Map();
    const parts: IXmlElement[] = xmlChildren(measures[m]!, "part");
    for (let p: number = 0; p < parts.length; ++p) {
      const part: IXmlElement = parts[p]!;
      const id: string | undefined = part.attributes.id;
      ids.add(id);
      let list: IXmlElement[] | undefined = byId.get(id);
      if (list === undefined) {
        list = [];
        byId.set(id, list);
      }
      for (let c: number = 0; c < part.children.length; ++c)
        list.push(part.children[c]!);
    }
    childrenByMeasure[m] = byId;
  }
  const result: IMusicXmlPart[] = [];
  for (const id of ids) {
    const partMeasures: IXmlElement[] = new Array(measures.length);
    for (let m: number = 0; m < measures.length; ++m) {
      partMeasures[m] = {
        ...measures[m]!,
        children: childrenByMeasure[m]!.get(id) ?? [],
      };
    }
    result.push({
      declaration: declaredById.get(id) ?? null,
      measures: partMeasures,
    });
  }
  return result;
}
