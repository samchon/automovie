import type {
  IAutoMovieAuditOutcome,
  IAutoMovieIntent,
  IAutoMovieResolveOutcome,
} from "@automovie/interface";

/** Public operations for Auto Movie Engine Composition Outcome. */
export namespace AutoMovieEngineCompositionOutcome {
  /**
   * Audit a declared outcome against measured contacts, failing and never
   * rewriting: every expected contact must be measured between its subjects (and
   * regions, when named) within its inclusive measurement window with at least
   * its impulse, and every forbidden contact must be absent. The findings name
   * each mismatch. An empty list means the measurement supports the outcome.
   *
   * @param outcome The outcome's contact expectations.
   * @param contacts The measured contacts, such as physics receipts mapped to
   *   subjects.
   * @returns One finding per mismatch.
   */
  export function audit(
    outcome: IAutoMovieAuditOutcome.IOutcome,
    contacts: readonly IAutoMovieAuditOutcome.IContact[],
  ): string[] {
    const findings: string[] = [];
    function matches(
      expectation: IAutoMovieAuditOutcome.IExpectation,
    ): IAutoMovieAuditOutcome.IContact[] {
      return contacts.filter(
        (c: IAutoMovieAuditOutcome.IContact): boolean =>
          expectation.window.start <= c.time &&
          c.time <= expectation.window.end &&
          [
            [c.a, c.b],
            [c.b, c.a],
          ].some(
            ([x, y]: IAutoMovieAuditOutcome.ISide[]): boolean =>
              x!.subject === expectation.a.subject &&
              y!.subject === expectation.b.subject &&
              (expectation.a.region === undefined ||
                x!.region === expectation.a.region) &&
              (expectation.b.region === undefined ||
                y!.region === expectation.b.region),
          ),
      );
    }
    function name(e: IAutoMovieAuditOutcome.IExpectation): string {
      return `${e.a.subject}${e.a.region ? `.${e.a.region}` : ""} - ${e.b.subject}${e.b.region ? `.${e.b.region}` : ""} in [${e.window.start}, ${e.window.end}] s`;
    }
    for (const expectation of outcome.required) {
      const found: IAutoMovieAuditOutcome.IContact[] = matches(expectation);
      const impulse: number = Math.max(
        0,
        ...found.map((c: IAutoMovieAuditOutcome.IContact): number => c.impulse),
      );
      if (found.length === 0)
        findings.push(`${outcome.id}: no measured contact ${name(expectation)}`);
      else if (impulse < (expectation.minimumImpulse ?? 0))
        findings.push(
          `${outcome.id}: contact ${name(expectation)} carries ${impulse} N s, below ${expectation.minimumImpulse}`,
        );
    }
    for (const expectation of outcome.forbidden ?? [])
      if (matches(expectation).length > 0)
        findings.push(`${outcome.id}: forbidden contact ${name(expectation)}`);
    return findings;
  }

  /**
   * The outcome of interacting intents from a production's own table: the first
   * rule whose predicate accepts the intents, else the table's default. The
   * engine only orders and applies the rules; their vocabulary and the outcome
   * classes are the production's.
   *
   * @param table The production's outcome table.
   * @param intents The interacting intents, such as an action and its answer.
   * @returns The outcome and the id of the rule that decided it (absent for the
   *   default).
   */
  export function resolve<Outcome extends string>(
    table: IAutoMovieResolveOutcome.ITable<Outcome>,
    intents: readonly IAutoMovieIntent[],
  ): IAutoMovieResolveOutcome.IResult<Outcome> {
    for (const rule of table.rules)
      if (rule.when(intents)) return { outcome: rule.outcome, rule: rule.id };
    return { outcome: table.otherwise };
  }
}
