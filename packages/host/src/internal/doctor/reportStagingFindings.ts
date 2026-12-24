import type {
  IAutoMovieQuantity,
  IAutoMovieStagingAddress,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
} from "@automovie/interface";

/**
 * Print what a staging did not reach.
 *
 * What gave way to the same statement or limit stands in one group, in the order of
 * the report. What no one opposed stands under its own name. A proven miss, a part
 * that was not tested and a field that was not read are errors, because silence
 * would pass for a success. A miss without a proof, an open question, an assumption,
 * a shortened addition and an unsettled result are warnings.
 *
 * @returns Whether there is no error.
 */
export function reportStagingFindings(
  report: IAutoMovieStagingReport,
  write: (line: string) => void,
): boolean {
  const groups: Map<string, string[]> = new Map();
  let success: boolean = true;
  function add(group: string, level: "error" | "warning", text: string): void {
    if (level === "error") success = false;
    const lines: string[] = groups.get(group) ?? [];
    groups.set(group, lines);
    lines.push(`  ${level} ${text}`);
  }
  function quantity({ value, unit }: IAutoMovieQuantity): string {
    return `${value} ${unit}`;
  }
  function address({ path, passes }: IAutoMovieStagingAddress): string {
    return `statement ${path.join("/")}${passes.length ? "#" + passes.join(".") : ""}`;
  }
  function opponent(item: IAutoMovieStagingOpponent): string {
    return item.type === "statement"
      ? address(item.statement)
      : `limit ${item.body} ${item.part} ${item.field} ${quantity(item.limit)}`;
  }
  function explain(
    outcome: Exclude<IAutoMovieStagingOutcome, { readonly type: "met" }>,
  ): string {
    switch (outcome.type) {
      case "impossible":
        return `misses ${quantity(outcome.remains)}: ${outcome.reason}`;
      case "nearest":
        return `misses ${quantity(outcome.remains)}`;
      case "undecided":
        return outcome.reason;
      case "untested":
        return `needs ${outcome.missing}`;
    }
  }
  function judge(
    own: string,
    { interval, part, outcome, worst }: IAutoMovieStagingAnswer,
    at: string = "",
  ): void {
    if (outcome.type === "met") return;
    const strongest: IAutoMovieStagingOpponent | undefined = "against" in outcome
      ? outcome.against[0]
      : undefined;
    add(
      strongest ? opponent(strongest) : own,
      outcome.type === "impossible" || outcome.type === "untested" ? "error" : "warning",
      `${outcome.type} ${own}${part === null ? "" : " " + part} from ${interval.start} to ${interval.end} s${
        worst === null ? "" : `, worst at ${worst} s`}: ${explain(outcome)}${at}`,
    );
  }

  for (
    const { statement, location, answers, unread, assumed, removed } of
    report.statements
  ) {
    const own: string = address(statement);
    const at: string = location === undefined
      ? ""
      : ` (${location.file}:${location.line}:${location.column})`;
    for (const answer of answers) judge(own, answer, at);
    if (unread.length) add(own, "error", `unread ${unread.join(", ")}${at}`);
    if (removed)
      add(own, "warning", `removed the share ${removed} of the addition${at}`);
    for (const item of assumed)
      add(own, "warning", `assumed ${JSON.stringify(item)}${at}`);
  }
  for (const { limit, answer } of report.limits) judge(opponent(limit), answer);
  for (const { a, b, answer } of report.pairs) judge(`pair ${a} ${b}`, answer);
  for (const { work, bodies, interval, rounds, remains } of report.rounds)
    add(`work ${work}`, "warning",
      `unsettled ${bodies.join(", ")} from ${interval.start} to ${interval.end} s: ${quantity(remains)} still changed after ${rounds} rounds`);

  for (const [group, lines] of groups) {
    write(`staging ${report.staging} ${group}`);
    for (const line of lines) write(line);
  }
  return success;
}
