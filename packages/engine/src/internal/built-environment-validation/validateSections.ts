import type {
  IAutoMovieConnectorSection,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/*
 * A varying section: 2+ stations from 0 to 1, increasing, each positive.
 */
export function validateSections(
  sections: readonly IAutoMovieConnectorSection[],
  path: string,
  collector: IAutoMovieViolationAppendSink.IPositive,
): void {
  if (sections.length < 2) {
    collector.push(
      "range",
      path,
      `a varying connector section needs at least 2 stations, but had ${sections.length}`,
      sections.length,
    );
    return;
  }
  if (sections[0]!.at !== 0)
    collector.push(
      "range",
      `${path}[0].at`,
      `a varying connector section must begin at 0, but began at ${sections[0]!.at}`,
      sections[0]!.at,
    );
  const last: number = sections.length - 1;
  if (sections[last]!.at !== 1)
    collector.push(
      "range",
      `${path}[${last}].at`,
      `a varying connector section must end at 1, but ended at ${sections[last]!.at}`,
      sections[last]!.at,
    );
  sections.forEach(
    (section: IAutoMovieConnectorSection, index: number): void => {
      if (index > 0 && section.at <= sections[index - 1]!.at)
        collector.push(
          "range",
          `${path}[${index}].at`,
          `connector section stations must strictly increase, but ${section.at} followed ${sections[index - 1]!.at}`,
          section.at,
        );
      collector.positive(
        `${path}[${index}].width`,
        section.width,
        "section width",
      );
      collector.positive(
        `${path}[${index}].clearHeight`,
        section.clearHeight,
        "section clear height",
      );
    },
  );
}
