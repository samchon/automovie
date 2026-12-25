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
 * the report. What no one opposed stands under its own name. Each line begins with the
 * outcome that the compiler gave. `AutoMovieCompiler.audit` alone judges the whole.
 */
export function reportStagingFindings(
  report: IAutoMovieStagingReport,
  write: (line: string) => void,
): void {
  const groups: Map<string, string[]> = new Map();
  function add(group: string, text: string): void {
    const lines: string[] = groups.get(group) ?? [];
    groups.set(group, lines);
    lines.push(`  ${text}`);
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
      `${outcome.type} ${own}${part === null ? "" : " " + part} from ${interval.start} to ${interval.end} s${
        worst === null ? "" : `, worst at ${worst} s`}: ${explain(outcome)}${at}`,
    );
  }

  for (
    const { statement, location, wish, answers, unread, assumed, removed } of
    report.statements
  ) {
    const own: string = `${wish ? "wish, " : ""}${address(statement)}`;
    const at: string = location === undefined
      ? ""
      : ` (${location.file}:${location.line}:${location.column})`;
    for (const answer of answers) judge(own, answer, at);
    if (unread.length) add(own, `unread ${unread.join(", ")}${at}`);
    if (removed)
      add(own, `removed the share ${removed} of the addition${at}`);
    for (const item of assumed)
      add(own, `assumed ${JSON.stringify(item)}${at}`);
  }
  for (const { limit, answer } of report.limits) judge(opponent(limit), answer);
  for (const { a, b, answer } of report.pairs) judge(`pair ${a} ${b}`, answer);
  for (const { work, bodies, interval, rounds, remains } of report.rounds)
    add(`work ${work}`,
      `unsettled ${bodies.join(", ")} from ${interval.start} to ${interval.end} s: ${quantity(remains)} still changed after ${rounds} rounds`);

  for (const [group, lines] of groups) {
    write(`staging ${report.staging} ${group}`);
    for (const line of lines) write(line);
  }
}
