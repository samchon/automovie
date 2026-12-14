import type {
  IAutoMovieDesignIssue,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/*
 * One issue: a detail, and subjects that resolve once each.
 */
export function validateIssue(
  issue: IAutoMovieDesignIssue,
  primitiveIds: ReadonlySet<string>,
  candidateIds: ReadonlySet<string>,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  out.nonEmpty(`${path}.detail`, issue.detail, "design issue detail");
  if (issue.subjects.length === 0)
    out.push(
      "range",
      `${path}.subjects`,
      "a design issue must name at least one primitive or candidate",
      issue.subjects,
    );
  const subjectsSeen: Set<string> = new Set();
  issue.subjects.forEach((subject: string, subjectIndex: number): void => {
    const subjectPath: string = `${path}.subjects[${subjectIndex}]`;
    if (!primitiveIds.has(subject) && !candidateIds.has(subject))
      out.push(
        "type",
        subjectPath,
        `design issue subject "${subject}" resolves to no primitive or candidate`,
        subject,
      );
    if (subjectsSeen.has(subject))
      out.push(
        "type",
        subjectPath,
        `design issue subject "${subject}" is duplicated`,
        subject,
      );
    subjectsSeen.add(subject);
  });
}
