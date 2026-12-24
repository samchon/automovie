import type { IScoreJump } from "../score/IScoreJump";
import type { IScoreRepeat } from "../score/IScoreRepeat";
import type { IMusicXmlPart } from "./IMusicXmlPart";
import type { IXmlElement } from "./IXmlElement";
import { xmlChildren } from "./xmlChildren";

/**
 * Read what each bar says about the order of playing. Every part may write the
 * same signs, so a sign counts once.
 *
 * @reference W3C MusicXML 4.0, elements `barline`, `repeat`, `ending` and
 *   `sound`
 * @param report Told of a sign that is drawn without an instruction to play it,
 *   or that stands inside a bar.
 */
export function readMusicXmlRepeats(
  parts: readonly IMusicXmlPart[],
  report: (part: number, bar: number, reason: string) => void,
): IScoreRepeat[] {
  const length: number = Math.max(
    0,
    ...parts.map(({ measures }: IMusicXmlPart): number => measures.length),
  );
  const marks: IScoreRepeat[] = Array.from(
    { length },
    (): IScoreRepeat => ({
      forward: false,
      backward: null,
      endings: null,
      segno: [],
      coda: [],
      dacapo: null,
      dalsegno: null,
      tocoda: null,
      fine: null,
    }),
  );
  parts.forEach(({ measures }: IMusicXmlPart, part: number): void => {
    let open: readonly number[] | null = null;
    measures.forEach((measure: IXmlElement, bar: number): void => {
      const mark: IScoreRepeat = marks[bar]!;
      let closed: boolean = false;
      for (const barline of xmlChildren(measure, "barline")) {
        for (const ending of xmlChildren(barline, "ending"))
          if (ending.attributes.type === "start")
            open = listOf(ending.attributes.number ?? "");
          else closed = true;
        for (const { attributes } of xmlChildren(barline, "repeat")) {
          if (barline.attributes.location === "middle")
            report(part, bar, "a repeat inside a bar is taken at the bar's edge");
          if (attributes.direction === "forward") mark.forward = true;
          else
            mark.backward ??= {
              times:
                attributes.times === undefined ? null : Number(attributes.times),
              afterJump: attributes["after-jump"] === "yes",
            };
        }
      }
      mark.endings ??= open;
      if (closed) open = null;

      const directions: IXmlElement[] = xmlChildren(measure, "direction");
      const sounds: IXmlElement[] = [measure, ...directions].flatMap(
        (element: IXmlElement): IXmlElement[] => xmlChildren(element, "sound"),
      );
      for (const { attributes } of sounds) {
        for (const sign of ["segno", "coda"] as const)
          if (attributes[sign] !== undefined) mark[sign].push(attributes[sign]);
        if (attributes["forward-repeat"] === "yes") mark.forward = true;
        const times: readonly number[] | null =
          attributes["time-only"] === undefined
            ? null
            : listOf(attributes["time-only"]);
        for (const name of ["dacapo", "dalsegno", "tocoda", "fine"] as const) {
          const target: string | undefined = attributes[name];
          if (target === undefined || (name === "dacapo" && target !== "yes"))
            continue;
          const jump: IScoreJump = { target, times };
          mark[name] ??= jump;
        }
      }
      for (const sign of ["segno", "coda"] as const)
        if (
          directions.some((direction: IXmlElement): boolean =>
            xmlChildren(direction, "direction-type").some(
              (type: IXmlElement): boolean =>
                xmlChildren(type, sign).length !== 0,
            ),
          ) &&
          !sounds.some(
            ({ attributes }: IXmlElement): boolean =>
              attributes[sign] !== undefined ||
              attributes[sign === "segno" ? "dalsegno" : "tocoda"] !== undefined,
          )
        )
          report(
            part,
            bar,
            `a ${sign} is drawn without a sound that says how to play it`,
          );
    });
  });
  return marks;
}

/** The whole numbers of a list such as "1, 2". */
function listOf(text: string): number[] {
  return text
    .split(",")
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item.length !== 0)
    .map(Number);
}
