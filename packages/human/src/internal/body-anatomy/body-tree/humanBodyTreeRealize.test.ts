import type {
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionTrim,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftContract,
  IAutoMovieSolidBody,
  IAutoMovieVector3,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { makeCylinderPart } from "../../test/geometry/makeCylinderPart";
import { humanBodyTreeRealize } from "./humanBodyTreeRealize";

test("a rejected opening leaves no boundary points and a scaled retry publishes only its own hole", (): void => {
  const sources: Map<string, IAutoMovieViewPart> = new Map();
  const limits: IAutoMovieHumanBodyTree.ILimits = {
    count: 8, tolerance: 0.01, grazing: 0.1, gap: 1,
  };
  for (const radius of [0.02, 0.03]) {
    sources.set("wall", makeCylinderPart(
      "wall", [0, 0, 0], [0, 0, -100], [1, 0, 0],
      radius * 1000, [0, 25, 50, 75, 100],
    ));
    const guesses: IAutoMovieConstructionChartPoint[] = Array.from(
      { length: 8 }, (_: unknown, i: number): IAutoMovieConstructionChartPoint => ({
        station: 0.05 + 0.01 * Math.sin(i * Math.PI / 4),
        phase: 0.4 * Math.cos(i * Math.PI / 4),
      }),
    );
    const cut: IAutoMovieConstructionTrim = {
      type: "trim", name: "opening", face: "wall",
      host: { type: "source", name: "wall", source: "wall" },
      guesses,
      landmarks: guesses.map(({ station, phase }): IAutoMovieVector3 => ({
        x: radius * Math.cos(phase), y: radius * Math.sin(phase), z: -station,
      })),
    };
    const failures: IAutoMovieLoftContract.IDiagnostic[] = [];
    const broken: IAutoMovieConstructionTrim = {
      ...cut, landmarks: [...cut.landmarks.slice(0, -1), { x: 0, y: 0, z: 1 }],
    };
    const rejected: IAutoMovieHumanBodyTree.IOutput = humanBodyTreeRealize(
      "body", broken,
      limits, failures, sources,
    );
    assert.ok(failures.some((d) => d.producer === "tree.opening"));
    assert.equal(rejected.body.points.length, 0);
    assert.equal(rejected.body.faces[0]!.cycles.length, 0);
    const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
    const retry: IAutoMovieHumanBodyTree.IOutput =
      humanBodyTreeRealize("body", cut, limits, diagnostics, sources);
    assert.deepEqual(diagnostics, []);
    const cycles: readonly IAutoMovieSolidBody.IPublishedFaceCycle[] = retry.body.faces[0]!.cycles;
    assert.equal(cycles.length, 1);
    assert.equal(cycles[0]!.kind, "hole");
    assert.equal(new Set(cycles[0]!.points).size, retry.body.points.length);
    assert.ok(retry.body.points.length >= guesses.length);
    // A later rejected sibling must preserve all earlier point authorities.
    const mixedDiagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
    const mixed: IAutoMovieHumanBodyTree.IOutput = humanBodyTreeRealize(
      "body", { ...broken, name: "failed", host: cut }, limits, mixedDiagnostics, sources,
    );
    assert.deepEqual(mixedDiagnostics.map((d) => d.producer), ["tree.failed"]);
    assert.deepEqual(mixed.body, retry.body);
    for (const [index, id] of cycles[0]!.points.entries()) {
      const point: IAutoMovieSolidBody.IPublishedPoint = retry.body.points[id]!;
      assert.equal(point.chain, "wall");
      // Both charts copy the same trim address without conversion.
      assert.ok(Object.is(point.chart[0], cycles[0]!.chart[index]![0]));
      assert.ok(Object.is(point.chart[1], cycles[0]!.chart[index]![1]));
    }
    assert.equal(rejected.body.points.length, 0);
  }
});

test("a missing view source reaches the body tree with its original invocation key", (): void => {
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const tree: IAutoMovieHumanBodyTree.IOutput = humanBodyTreeRealize(
    "body",
    { type: "source", name: "arm", source: "arm.left" },
    { count: 8, tolerance: 0.01, grazing: 0.1, gap: 1 },
    diagnostics,
    new Map(),
  );
  assert.deepEqual(tree.chains, []);
  assert.deepEqual(tree.body.faces, []);
  assert.equal(diagnostics.length, 1);
  const record: IAutoMovieLoftContract.IDiagnostic = diagnostics[0]!;
  assert.equal(record.producer, "tree.arm");
  assert.equal(record.contract, "source");
  assert.equal(record.findings?.length, 1);
  const finding: NonNullable<typeof record.findings>[number] = record.findings![0]!;
  assert.equal(finding.domain, "geometry");
  assert.equal(finding.kind, "construction");
  assert.equal(finding.severity, "error");
  assert.equal(finding.path, "$input.source");
  assert.equal(finding.value, "arm.left");
  assert.equal(finding.reason, "evaluated source arm.left is absent from this invocation");
  assert.equal(record.detail, finding.reason);
  assert.match(finding.fix, /arm\.left/);
});
