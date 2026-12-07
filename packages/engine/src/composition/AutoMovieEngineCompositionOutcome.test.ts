import assert from "node:assert/strict";
import type { IAutoMovieAuditOutcome, IAutoMovieIntent, IAutoMovieResolveOutcome } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineCompositionOutcome } from "./AutoMovieEngineCompositionOutcome";

describe("AutoMovieEngineCompositionOutcome.audit", (): void => {
  /**
   * `auditOutcome` reports every required contact that was not measured or
   * carried too little impulse, and every forbidden contact that was, without
   * rewriting either list.
   *
   * Expectation: `a.hand` on `b.head` within [0.3, 0.5] s, at least 1 N s.
   *
   * Scenarios:
   *
   * 1. A contact named the other way round (`b.head` on `a.hand`) at 0.5 s, the
   *    window's closed end, carrying 2 N s satisfies it: no finding.
   * 2. The same contact at 0.6 s is outside the window: "no measured contact".
   * 3. Two contacts of 0.25 and 0.5 N s: the strongest, 0.5 N s, is below 1 N s.
   * 4. An expectation naming no regions matches any region, and with no minimum a 0
   *    N s touch satisfies it.
   * 5. The expectation as forbidden reports the matching contact, while a contact on
   *    another region (`a.foot`) does not match it.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names reversed contacts, the closed time window, the minimum impulse, wildcard regions and forbidden matches.
   * @evidence contracts/development/testing.md#behavioral-verification Passes authored outcome expectations and measured contact records to CompositionOutcome.audit and compares its findings, including their details.
   * @evidence contracts/development/testing.md#independent-expectations The 0.5 s endpoint belongs to the window and 0.6 s does not. The greater weak impulse is 0.5 N s, below 1 N s. The wildcard admits a foot contact with zero impulse, while only the matching hand pair produces a forbidden finding.
   */
  test("auditOutcome reports every required contact that was not measured or carried too little impulse, and every forbidden contact that was, without rewriting either list", (): void => {
    const expectation: IAutoMovieAuditOutcome.IExpectation = {
      a: { subject: "a", region: "hand" },
      b: { subject: "b", region: "head" },
      window: { start: 0.3, end: 0.5 },
      minimumImpulse: 1,
    };
    const required: IAutoMovieAuditOutcome.IOutcome = {
      id: "lands",
      required: [expectation],
    };
    function contact(
      seconds: number,
      impulse: number,
      region: string = "hand",
    ): IAutoMovieAuditOutcome.IContact {
      return {
        a: { subject: "b", region: "head" },
        b: { subject: "a", region },
        time: seconds,
        impulse,
      };
    }
    const name: string = "a.hand - b.head in [0.3, 0.5] s";

    assert.deepEqual(AutoMovieEngineCompositionOutcome.audit(required, [contact(0.5, 2)]), [], "a reversed contact at the window's end satisfies it");
    assert.deepEqual(AutoMovieEngineCompositionOutcome.audit(required, [contact(0.6, 2)]), [`lands: no measured contact ${name}`], "a contact after the window is missing");
    assert.deepEqual(AutoMovieEngineCompositionOutcome.audit(required, [
        contact(0.3, 0.25),
        contact(0.4, 0.5),
      ]), [`lands: contact ${name} carries 0.5 N s, below 1`], "the strongest of two weak contacts is reported");
    assert.deepEqual(AutoMovieEngineCompositionOutcome.audit(
        {
          id: "meets",
          required: [
            {
              a: { subject: "a" },
              b: { subject: "b" },
              window: { start: 0, end: 1 },
            },
          ],
        },
        [contact(0.5, 0, "foot")],
      ), [], "an expectation naming no regions and no minimum takes any touch");
    const forbidden: IAutoMovieAuditOutcome.IOutcome = {
      id: "misses",
      required: [],
      forbidden: [expectation],
    };
    assert.deepEqual([
        AutoMovieEngineCompositionOutcome.audit(forbidden, [contact(0.4, 2)]),
        AutoMovieEngineCompositionOutcome.audit(forbidden, [
          contact(0.4, 2, "foot"),
        ]),
      ], [[`misses: forbidden contact ${name}`], []], "a forbidden contact is reported and another region is not");
  });
});

describe("AutoMovieEngineCompositionOutcome.resolve", (): void => {
  /**
   * `resolveOutcome` decides by the first rule whose condition holds, naming that
   * rule, and otherwise by the table's default, naming none.
   *
   * Scenarios, rules `dodged` then `guarded`, default `lands`:
   *
   * 1. A dodge decides `misses` by `dodged`.
   * 2. A guard and a dodge together still decide by `dodged`, the first rule.
   * 3. A guard alone decides `blocked` by `guarded`.
   * 4. A lone reach falls to the default with no rule.
   *
   * @evidence contracts/development/common.md#meaningful-documentation States the single-match, overlap, second-rule and default outcome cases and whether a rule id accompanies each result.
   * @evidence contracts/development/testing.md#behavioral-verification Passes prepared intent lists and two predicate rules directly to CompositionOutcome.resolve and compares the returned pairs of outcome and rule.
   * @evidence contracts/development/testing.md#independent-expectations Literal rule order places dodged before guarded when both hold. Single matches identify their own rules, and neither predicate holds on reach alone, leaving only the lands default.
   */
  test("resolveOutcome decides by the first rule whose condition holds, naming that rule, and otherwise by the table's default, naming none", (): void => {
    function act(capability: string): IAutoMovieIntent {
      return {
        subject: "a",
        capability,
      };
    }
    const has =
      (capability: string) =>
      (intents: readonly IAutoMovieIntent[]): boolean =>
        intents.some(
          (i: IAutoMovieIntent): boolean => i.capability === capability,
        );
    const table: IAutoMovieResolveOutcome.ITable<"lands" | "misses" | "blocked"> =
      {
        rules: [
          { id: "dodged", when: has("dodge"), outcome: "misses" },
          { id: "guarded", when: has("guard"), outcome: "blocked" },
        ],
        otherwise: "lands",
      };
    assert.deepEqual([
        AutoMovieEngineCompositionOutcome.resolve(table, [
          act("reach"),
          act("dodge"),
        ]),
        AutoMovieEngineCompositionOutcome.resolve(table, [
          act("guard"),
          act("dodge"),
        ]),
        AutoMovieEngineCompositionOutcome.resolve(table, [act("guard")]),
        AutoMovieEngineCompositionOutcome.resolve(table, [act("reach")]),
      ], [
        { outcome: "misses", rule: "dodged" },
        { outcome: "misses", rule: "dodged" },
        { outcome: "blocked", rule: "guarded" },
        { outcome: "lands" },
      ], "the first holding rule decides, else the default");
  });
});
