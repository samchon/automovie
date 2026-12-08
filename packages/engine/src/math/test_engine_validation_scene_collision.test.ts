import {
  AutoMovieEngineCollision,
  AutoMovieEnginePhysicalGeometry,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieSceneCollision as Collision,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * Compare two candidate searches against known closed solids and named
 * permission.
 *
 * Scenarios:
 *
 * 1. Both searches agree with an exhaustive sphere oracle across formations, a
 *    prop and independently nested paths. Input order cannot change the
 *    findings.
 * 2. A closed solid wholly inside a box produces a signed negative witness. Exact
 *    tangency remains a candidate, while a remote part yields no finding.
 * 3. A named hand contact expires exactly when its half-open window ends,
 *    without affecting the independent forearm contact. Punctuation in paths
 *    keeps two distinct pairs separate even when their joined names agree.
 * 4. Proxies, envelope-only and absent geometry retain distinct evidence; an
 *    exhausted search reports remaining work.
 * 5. Enclosing cord segments in one deformable body skip their own pairs, prove
 *    clearance when separated, and stay below confirmation when they overlap a
 *    post.
 * 6. A shared solid binds its contact geometry once within each evaluated
 *    scene and supplies the same colliders to injected queries.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers search equivalence, geometry witness kinds, timed collision permissions, order and budget and managed exclusions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls measureSceneCollision for two candidate searches and closed-solid fixtures, then changes permission windows, geometry certainty and work budget.
 * @evidence contracts/development/testing.md#independent-expectations An exhaustive sphere oracle fixes eligible pairs. The confirmed contained sphere has half a metre to the closest face. Permission intervals are end-exclusive and scope-specific, while a proxy or unresolved pair cannot certify displayed contact.
 */
export async function test_engine_validation_scene_collision(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const radius: number = 0.375;
  const formationA: Collision.IGroup = {
    id: "line-a",
    kind: "managed-formation",
  };
  const formationB: Collision.IGroup = {
    id: "line-b",
    kind: "managed-formation",
  };
  const rows: readonly (readonly [
    string,
    number,
    Collision.IGroup?,
    string?,
  ])[] = [
    ["line-a/slot-0", 0, formationA, "near"],
    ["line-a/slot-1", 0.25, formationA, "near"],
    ["line-a/slot-4097", 20, formationA, "far"],
    ["line-b/hero", 0.5, formationB, "near"],
    ["line-b/slot-0", -20, formationB, "west"],
    ["line-b/slot-1", 40, formationB, "east"],
    ["set/obstacle", 0.375],
    ["scene/nesting/actor-0", 80],
    ["scene/nesting/actor-1", 80.25],
  ];
  const parts: Collision.IPart[] = rows.map(
    ([id, x, group, region]): Collision.IPart => ({
      ...shapePart(id, x, { kind: "sphere", radius }),
      ...(group === undefined ? {} : { group }),
      ...(region === undefined ? {} : { region }),
    }),
  );
  const expected: string[] = [];
  for (const [i, [a, x, group]] of rows.entries())
    for (const [b, y, otherGroup] of rows.slice(i + 1))
      if (
        (group === undefined || group !== otherGroup) &&
        Math.abs(x - y) < 2 * radius
      )
        expected.push([a, b].sort(compareText).join("|"));

  const simple: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts,
      geometry,
      seconds: 0,
      maxComparisons: 200,
    },
  );
  const refined: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts,
      geometry,
      seconds: 0,
      maxComparisons: 200,
      refinement: "region",
    },
  );
  const reordered: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: parts.slice().reverse(),
      geometry,
      seconds: 0,
      maxComparisons: 200,
      refinement: "region",
    },
  );
  TestValidator.equals(
    "simple search matches exhaustive sphere oracle",
    simple.findings
      .map(({ first, second }) => `${first}|${second}`)
      .sort(compareText),
    expected.sort(compareText),
  );
  TestValidator.predicate(
    "every reference overlap is supported by displayed solid geometry",
    simple.findings.every(
      (finding: Collision.IFinding): boolean => finding.status === "confirmed",
    ),
  );
  TestValidator.equals(
    "region bounds preserve the same pair and witness order",
    refined.findings,
    simple.findings,
  );
  TestValidator.equals(
    "reordering cannot change the result",
    reordered,
    refined,
  );
  TestValidator.equals(
    "only the authored managed groups report internal exclusions",
    refined.internalGroups,
    [formationA, formationB],
  );
  TestValidator.equals(
    "fixed test scenes stay within the budget",
    [simple.budgetExhausted, refined.budgetExhausted],
    [false, false],
  );
  TestValidator.predicate(
    "region bounds remove some of the part comparisons in this fixture",
    refined.compared.parts < simple.compared.parts,
  );

  const box: IAutoMovieVector3 = { x: 0.5, y: 0.5, z: 0.5 };
  const inside: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: [
        shapePart("box", 0, { kind: "box", halfExtents: box }),
        shapePart("contents", 0.125, { kind: "sphere", radius: 0.125 }),
        shapePart("remote", 2, { kind: "sphere", radius: 0.125 }),
        shapePart("tangent", 0.75, { kind: "sphere", radius: 0.25 }),
      ],
      geometry,
      seconds: 0,
      maxComparisons: 50,
    },
  );
  TestValidator.equals(
    "containment and tangency are distinct",
    inside.findings.map(({ first, second, status }) => ({
      first,
      second,
      status,
    })),
    [
      { first: "box", second: "contents", status: "confirmed" },
      { first: "box", second: "tangent", status: "candidate" },
    ],
  );
  TestValidator.predicate(
    "the contained sphere is half a metre from clearing the closest face",
    inside.findings.some(
      (finding: Collision.IFinding): boolean =>
        finding.second === "contents" &&
        finding.separation !== null &&
        nclose(finding.separation, -0.5, 0.0001) &&
        finding.point !== null,
    ),
  );

  const held: Collision.IPart[] = [
    shapePart("bed/frame", 0, { kind: "box", halfExtents: box }),
    shapePart("person/forearm", -0.375, { kind: "sphere", radius: 0.25 }),
    shapePart("person/hand", 0.375, { kind: "sphere", radius: 0.25 }),
  ];
  const allowances: Collision.IAllowance[] = [
    {
      first: "person/hand",
      second: "bed/frame",
      startSeconds: 0,
      endSeconds: 0.5,
      maxPenetration: 0.4,
    },
    {
      first: "bed/frame",
      second: "person/hand",
      startSeconds: 0.25,
      endSeconds: 0.375,
      maxPenetration: 0.25,
    },
  ];
  const instants: ReadonlyArray<[number, Collision.IFinding["status"]]> = [
    [0.125, "permitted"],
    [0.25, "confirmed"],
    [0.375, "permitted"],
    [0.5, "confirmed"],
  ];
  for (const [seconds, status] of instants) {
    const actual: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
      {
        parts: held,
        geometry,
        seconds,
        allowances,
        maxComparisons: 50,
      },
    );
    TestValidator.equals(
      `named permission at ${seconds} seconds`,
      actual.findings.map(
        (finding: Collision.IFinding): string => finding.status,
      ),
      ["confirmed", status],
    );
  }

  const scoped: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: held,
      geometry,
      seconds: 0.125,
      allowances: [{ ...allowances[0]!, firstJoints: ["finger"] }],
      maxComparisons: 50,
    },
  );
  TestValidator.equals(
    "a joint-scoped window never relaxes whole-part shapes",
    scoped.findings.map(
      (finding: Collision.IFinding): string => finding.status,
    ),
    ["confirmed", "confirmed"],
  );

  const namedSolid: Parameters<typeof shapePart>[2] = {
    kind: "sphere",
    radius: 0.5,
  };
  const allowed: Collision.IResult =
    AutoMovieEngineCollision.measureSceneCollision({
      parts: [
        shapePart('C/"手"', 10.5, namedSolid),
        shapePart("A", 0, namedSolid),
        shapePart("A|B", 10, namedSolid),
        shapePart('B|C/"手"', 0.5, namedSolid),
      ],
      allowances: [
        {
          first: 'B|C/"手"',
          second: "A",
          startSeconds: 0,
          endSeconds: 1,
          maxPenetration: 0.75,
        },
      ],
      geometry,
      seconds: 0,
      maxComparisons: 50,
    });
  TestValidator.equals(
    "punctuation keeps reverse-authored permission on its exact pair",
    allowed.findings.map(({ first, second, status, allowance }) => ({
      first,
      second,
      status,
      allowance,
    })),
    [
      { first: "A", second: 'B|C/"手"', status: "permitted", allowance: 0.75 },
      { first: "A|B", second: 'C/"手"', status: "confirmed", allowance: null },
    ],
  );

  const proxy: Collision.IPart = shapePart(
    "proxy",
    2,
    { kind: "sphere", radius: 0.5 },
    "proxy",
  );
  const proxyTarget: Collision.IPart = shapePart("target", 2.25, {
    kind: "sphere",
    radius: 0.5,
  });
  const bounds: Collision.IPart = {
    id: "envelope",
    geometry: {
      kind: "envelope",
      bounds: { min: { x: 4.5, y: -1, z: -1 }, max: { x: 5.5, y: 1, z: 1 } },
    },
  };
  const candidate: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: [
        proxy,
        proxyTarget,
        bounds,
        shapePart("enclosed", 5, { kind: "sphere", radius: 0.5 }),
        { id: "unsupported", geometry: null },
      ],
      geometry,
      seconds: 0,
      maxComparisons: 50,
    },
  );
  TestValidator.equals(
    "proxy witness and bounds-only evidence are separate",
    candidate.findings.map(({ first, second, status, basis }) => ({
      first,
      second,
      status,
      basis,
    })),
    [
      {
        first: "enclosed",
        second: "envelope",
        status: "candidate",
        basis: "envelope",
      },
      { first: "proxy", second: "target", status: "proxy", basis: "proxy" },
    ],
  );
  TestValidator.predicate(
    "a box-only candidate has no manufactured point or depth",
    candidate.findings[0]?.point === null &&
      candidate.findings[0]?.separation === null,
  );
  TestValidator.equals(
    "unavailable geometry is explicit",
    candidate.unboundedParts,
    ["unsupported"],
  );

  const proxyMiss: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: [proxy, shapePart("remote", -2, { kind: "sphere", radius: 0.5 })],
      geometry,
      seconds: 0,
      maxComparisons: 50,
    },
  );
  TestValidator.equals(
    "even a disjoint proxy leaves displayed geometry unverified",
    { proxies: proxyMiss.proxyParts, findings: proxyMiss.findings },
    { proxies: ["proxy"], findings: [] },
  );

  const cord: Collision.IGroup = { id: "cord", kind: "deformable-body" };
  const segments: Collision.IPart[] = [0, 0.5].map(
    (x: number, index: number): Collision.IPart => ({
      ...shapePart(
        `cord/segment/${index}`,
        x + 10,
        { kind: "sphere", radius: 0.3 },
        "enclosing",
      ),
      group: cord,
    }),
  );
  const enclosedMiss: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: [
        ...segments,
        shapePart("post", 12, { kind: "sphere", radius: 0.5 }),
      ],
      geometry,
      seconds: 0,
      maxComparisons: 50,
    },
  );
  TestValidator.equals(
    "separated enclosing solids prove clearance and skip their own body's pairs",
    {
      findings: enclosedMiss.findings,
      proxies: enclosedMiss.proxyParts,
      groups: enclosedMiss.internalGroups,
    },
    { findings: [], proxies: [], groups: [cord] },
  );
  const enclosedHit: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: [
        ...segments,
        shapePart("post", 10.75, { kind: "sphere", radius: 0.5 }),
      ],
      geometry,
      seconds: 0,
      maxComparisons: 50,
    },
  );
  TestValidator.equals(
    "an enclosing overlap stays below displayed confirmation",
    enclosedHit.findings.map(({ first, second, status, basis }) => ({
      first,
      second,
      status,
      basis,
    })),
    [
      {
        first: "cord/segment/0",
        second: "post",
        status: "proxy",
        basis: "proxy",
      },
      {
        first: "cord/segment/1",
        second: "post",
        status: "proxy",
        basis: "proxy",
      },
    ],
  );

  const budget: Collision.IResult = AutoMovieEngineCollision.measureSceneCollision(
    {
      parts: [proxy, proxyTarget],
      geometry,
      seconds: 0,
      maxComparisons: 2,
    },
  );
  TestValidator.equals(
    "zero narrow work cannot establish a clean result",
    {
      exhausted: budget.budgetExhausted,
      shapes: budget.compared.shapes,
      findings: budget.findings,
    },
    { exhausted: true, shapes: 0, findings: [] },
  );
  assert.throws(
    (): Collision.IResult =>
      AutoMovieEngineCollision.measureSceneCollision({
        parts: [proxy, proxy],
        geometry,
        seconds: 0,
        maxComparisons: 100,
      }),
    /distinct paths/,
  );

  checkPlacedShapeReuse(geometry);
}

/** Verify contracted world snapshots and fixed geometry work in a dense row. */
function checkPlacedShapeReuse(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
): void {
  const hub: Collision.IPart = shapePart("hub", 0, {
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
  });
  assert.ok(hub.geometry?.kind === "shape");
  const collider: IAutoMoviePreparePhysicalGeometry.ICollider =
    hub.geometry.collider;
  const transform: IAutoMoviePhysicalShape["transform"] =
    collider.shape.transform;
  let profileReads: number = 0;
  collider.shape = {
    ...collider.shape,
    get transform(): IAutoMoviePhysicalShape["transform"] {
      ++profileReads;
      return transform;
    },
  };
  const group: Collision.IGroup = { id: "targets", kind: "rigid-assembly" };
  const targets: readonly Collision.IPart[] = [0.25, 0.375, 0.5, 0.625].map(
    (x: number, i: number): Collision.IPart => ({
      ...shapePart(`target/${i}`, x, { kind: "sphere", radius: 0.25 }),
      group,
    }),
  );
  const dense: Collision.IProps = {
    parts: [hub, ...targets],
    geometry,
    seconds: 0,
    maxComparisons: 30,
  };
  const single: Collision.IResult =
    AutoMovieEngineCollision.measureSceneCollision({
      ...dense,
      parts: [hub, targets[0]!],
    });
  assert.equal(single.compared.shapes, 1);
  const singleReads: number = profileReads;
  profileReads = 0;
  const native: Collision.IResult =
    AutoMovieEngineCollision.measureSceneCollision(dense);
  assert.equal(native.compared.shapes, targets.length);
  assert.equal(
    profileReads,
    singleReads,
    "the hub profile is bound once per scene",
  );

  const calls: string[] = [];
  const injected: Collision.IProps["geometry"] = {
    contact(a, b, t, prediction) {
      assert.equal(this, injected);
      assert.equal(a, collider);
      const target: Collision.IPart | undefined = targets.find(
        ({ id }) => id === b.body,
      );
      assert.ok(target?.geometry?.kind === "shape");
      assert.equal(b, target.geometry.collider);
      calls.push(b.body);
      return geometry.contact(a, b, t, prediction);
    },
  };
  profileReads = 0;
  const forwarded: Collision.IResult =
    AutoMovieEngineCollision.measureSceneCollision({
      ...dense,
      geometry: injected,
    });
  assert.deepEqual(forwarded, native);
  assert.deepEqual(
    calls,
    targets.map(({ id }) => id),
  );
  assert.ok(
    profileReads > singleReads,
    "forwarded requests retain ordinary native reads",
  );

  collider.pose.position.x = 5;
  profileReads = 0;
  const moved: Collision.IResult =
    AutoMovieEngineCollision.measureSceneCollision({ ...dense, seconds: 1 });
  assert.deepEqual(moved.findings, []);
  assert.equal(moved.compared.shapes, 0);
  assert.equal(
    profileReads,
    1,
    "a culled part reads only its current world bounds",
  );
}

/** Order paths by code unit, independent of locale. */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Construct an admitted sphere or closed box centred on the world X axis. */
function shapePart(
  id: string,
  x: number,
  volume:
    | Pick<
        Extract<IAutoMoviePhysicalShape, { kind: "sphere" }>,
        "kind" | "radius"
      >
    | Pick<
        Extract<IAutoMoviePhysicalShape, { kind: "box" }>,
        "kind" | "halfExtents"
      >,
  basis: "displayed" | "enclosing" | "proxy" = "displayed",
): Collision.IPart {
  return {
    id,
    geometry: {
      kind: "shape",
      basis,
      collider: {
        body: id,
        bone: "root",
        shape: {
          ...volume,
          id,
          material: "solid",
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
        pose: {
          position: { x, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
  };
}
