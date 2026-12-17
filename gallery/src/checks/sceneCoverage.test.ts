import assert from "node:assert/strict";
import { test } from "vitest";

import type { checkSceneTakes } from "./checkSceneTakes";
import type { sceneChecks } from "./sceneChecks";
import { sceneCoverage } from "./sceneCoverage";

test("the unverified ledger names exactly the played takes no check reads", (): void => {
  const takes: sceneCoverage.ITake[] = sceneCoverage.list();
  const audit: sceneCoverage.IAudit = sceneCoverage.audit(takes);
  const unread: Record<string, number[]> = {};
  for (const take of takes)
    if (take.readers.length === 0) (unread[take.id] ??= []).push(take.index);
  assert.deepEqual(audit, { unlisted: [], stale: [], orphans: [] }, [
    "Register a reader for each unlisted take, remove each stale entry and correct each orphan reader.",
    "Takes no check reads: " + JSON.stringify(unread),
  ].join("\n"));
  const read: number = takes.filter((take: sceneCoverage.ITake): boolean => take.readers.length !== 0).length;
  const listed: number = Object.values(sceneCoverage.UNVERIFIED).reduce((sum: number, indices) => sum + indices.length, 0);
  assert.equal(read + listed, takes.length);
});

test("the ledger audit fails a new unread take, a stale entry and an orphan reader", (): void => {
  const reader = (scene: string, takes: number[]): checkSceneTakes.ITrackReader =>
    ({ scene, takes, readTrack: (): void => undefined });
  const checks: sceneChecks.ICheck[] = [
    { name: "first", readers: [reader("a", [1]), reader("a", [1, 2])], probe: null },
    { name: "second", readers: [reader("gone", [0])], probe: null },
  ];
  const jobs: checkSceneTakes.ITakeJob[] = [0, 1].map((index: number) => ({ id: "a", index, label: String(index) }));
  const takes: sceneCoverage.ITake[] = sceneCoverage.list(jobs, checks);
  assert.deepEqual(takes.map(({ readers }) => readers), [[], ["first", "first"]]);
  assert.deepEqual(sceneCoverage.audit(takes, checks, {}), {
    unlisted: ["a:0"], stale: [], orphans: ["first: a:2", "second: gone:0"],
  });
  assert.deepEqual(sceneCoverage.audit(takes, [], { a: [0, 1], b: [0] }), {
    unlisted: [], stale: ["a:1", "b:0"], orphans: [],
  });
  assert.deepEqual(sceneCoverage.audit(takes, [], { a: [0] }), { unlisted: [], stale: [], orphans: [] });
});
