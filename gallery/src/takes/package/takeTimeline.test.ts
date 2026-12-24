import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedEvent,
  IAutoMovieStagedInstant,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IStagedAct } from "../../playground/structures/IStagedAct";
import { takeTimeline } from "./takeTimeline";

const location = { file: "test.ts", line: 1, column: 1 };
const named = (type: string, id: string, more: object = {}): IAutoMovieStagingStatement =>
  ({ type, id, location, ...more }) as unknown as IAutoMovieStagingStatement;
const group = (id: string, statements: readonly IAutoMovieStagingStatement[] = []): IAutoMovieStagingStatement =>
  named("group", id, { statements });
const cycle = (id: string, statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStagingStatement =>
  named("cycle", id, { members: [{ phase: 0, statements }] });

const instant = (path: string, second: number | null, passes: readonly number[] = []): IAutoMovieStagedInstant =>
  ({ statement: { path: path.split("/"), passes }, second });
const event = (path: string, kind: IAutoMovieStagedEvent["kind"], second: number): IAutoMovieStagedEvent => ({
  second, kind, statement: { path: path.split("/"), passes: [] }, bodies: new Int32Array([0, 1]),
  relation: -1, normal: null, point: null, impulse: null, speed: null,
});
const act = (path: string, ...bodies: readonly string[]): IStagedAct => ({ name: "Builder.acts", path: path.split("/"), bodies });

function timeline(
  acts: readonly IStagedAct[],
  statements: readonly IAutoMovieStagingStatement[],
  instants: readonly IAutoMovieStagedInstant[],
  events: readonly IAutoMovieStagedEvent[] = [],
) {
  return takeTimeline({
    acts, statements,
    motion: {
      interval: { start: 0, end: 9 }, instants, events,
      bodies: ["a", "b", "crate"].map((id) => ({ id }) as IAutoMovieStagedBody),
    },
  });
}

describe("takeTimeline", (): void => {
  test("an act lies on the lane of each body that acts, with its moments in order", (): void => {
    const { duration, tracks } = timeline(
      [act("lifts", "b", "a")], [group("lifts")],
      [instant("lifts/end", 2), instant("lifts/begin", 1), instant("lifts/way/contact", 1.4), instant("drops/begin", 5)],
    );
    assert.equal(duration, 9);
    const span = {
      name: "Builder.acts", id: "lifts", from: 1, to: 2, overlay: false,
      events: [{ name: "begin", seconds: 1 }, { name: "way/contact", seconds: 1.4 }, { name: "end", seconds: 2 }],
    };
    assert.deepEqual(tracks, [{ subject: "a", spans: [span] }, { subject: "b", spans: [span] }]);
  });

  test("a statement that goes on to the end of the staging does not make its act longer", (): void => {
    const statements = [group("strikes", [
      named("meeting", "solid", { when: { type: "interval", from: { type: "instant", id: "begin" }, to: null } }),
    ])];
    const events = [event("strikes/solid", "begin", 1), event("strikes/hits", "impact", 1.8), event("strikes/solid", "end", 9)];
    const spanOf = (instants: readonly IAutoMovieStagedInstant[]) => {
      const { from, to } = timeline([act("strikes", "a")], statements, instants, events).tracks[0]!.spans[0]!;
      return [from, to];
    };
    assert.deepEqual(spanOf([instant("strikes/begin", 1), instant("strikes/end", 2)]), [1, 2]);
    assert.deepEqual(spanOf([instant("strikes/begin", 1), instant("strikes/end", null)]), [1, 1.8]);
    assert.deepEqual(spanOf([]), [1, 1.8]);
  });

  test("a cycle inside an act makes one span, and a cycle around it one for each pass", (): void => {
    const passes = [0, 1, 2];
    const inside = timeline(
      [act("walks", "a")], [group("walks", [cycle("pass", [named("instant", "lands")])])],
      passes.map((pass) => instant("walks/pass/lands", 1 + pass, [pass])),
    );
    assert.deepEqual(inside.tracks[0]!.spans.map(({ id, from, to }) => [id, from, to]), [["walks", 1, 3]]);
    const around = timeline(
      [act("again/pats", "a")], [cycle("again", [group("pats")])],
      passes.flatMap((pass) => [instant("again/pats/begin", 2 * pass, [pass]), instant("again/pats/end", 2 * pass + 1, [pass])]),
    );
    assert.deepEqual(around.tracks[0]!.spans.map(({ id, from, to }) => [id, from, to]),
      [["pats#0", 0, 1], ["pats#1", 2, 3], ["pats#2", 4, 5]]);
  });

  test("an act that begins while another one lasts lies over it", (): void => {
    const { tracks } = timeline(
      [act("waves", "a"), act("walks", "a"), act("stops", "a")], [group("waves"), group("walks"), group("stops")],
      [["walks", 0, 4], ["waves", 1, 2], ["stops", 4, 5]].flatMap(([id, from, to]) =>
        [instant(`${id}/begin`, Number(from)), instant(`${id}/end`, Number(to))]),
    );
    assert.deepEqual(tracks[0]!.spans.map(({ id, overlay }) => [id, overlay]), [["walks", false], ["waves", true], ["stops", false]]);
  });

  test("an act that never happened has no span and is listed", (): void => {
    const { tracks, missing } = timeline([act("falls", "a")], [group("falls")], [instant("falls/begin", null), instant("falls/end", null)]);
    assert.deepEqual(tracks, []);
    assert.deepEqual(missing, ["falls"]);
  });
});
