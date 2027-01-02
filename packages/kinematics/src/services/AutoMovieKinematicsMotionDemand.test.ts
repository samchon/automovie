import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { restedCoordinates } from "../internal/least-work/restedCoordinates";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { weighLinks } from "../internal/tree-sweep/weighLinks";
import { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

type IDemand = AutoMovieKinematicsMotionDemand.IDemand;

const instant = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });

function trace(declared: IAutoMovieStaging, outputs: readonly AutoMovieKinematicsMotionDemand.IOutput[] | null): IDemand & { readonly staging: IAutoMovieResolvedStaging } {
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  return { ...acceptStaged(AutoMovieKinematicsMotionDemand.trace({ staging, reads, outputs })), staging };
}

/** The coordinates that may stand at rest, with the masses that the rig states. */
function rest(rig: IAutoMovieResolvedRig, within: number): ReadonlySet<number> {
  return restedCoordinates(rig, weighLinks(rig).masses, within);
}

/** The coordinates of one body that are needed, by the names of their joints. */
function joints({ unknowns, staging }: ReturnType<typeof trace>, body: number): readonly string[] {
  const { coordinates } = staging.bodies[body]!.rig;
  const own: readonly number[] = unknowns.filter(({ unknown }) => unknown.body === body).flatMap(({ unknown }) => [...unknown.coordinates]);
  return [...new Set(own.map((one) => coordinates[one]!.of))].sort();
}

/** Ids of the statements that count, or of those that nothing reads. */
function named({ staging }: ReturnType<typeof trace>, numbers: Int32Array): readonly string[] {
  return Array.from(numbers, (number) => staging.statements[number]!.address.path.at(-1)!);
}

describe("What is read of a motion", (): void => {
  test("without an output everything is needed", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const { unknowns, unread } = trace(declared, null);
      assert.deepEqual([...new Set(unknowns.map((one) => one.unknown.body))].sort(), declared.bodies.map((_, index) => index));
      assert.equal(unread.length, 0);
    }
  });

  test("a held body needs what holds it", (): void => {
    const { unknowns } = trace(PERSON_LIFTS_STAGING, [{ body: 2, links: null, channels: null, from: 0, to: 1 }]);
    assert.ok(unknowns.some((one) => one.unknown.body === 1 && one.unknown.root));
  });

  test("no output and no judgement leave the statement graph unread", () => {
    const staging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.filter(({ type }) => type === "instant"),
    }));
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    let visits = 0;
    const result = acceptStaged(AutoMovieKinematicsMotionDemand.trace({
      staging, outputs: [], reads: { ...reads, get roots() { ++visits; return reads.roots; } },
    }));
    assert.equal(visits, 0);
    assert.deepEqual(result.unread, Int32Array.from(staging.statements.keys()));

    // Edit outputs from empty to body 0 and restore to empty: parity and zero unread-graph work restored.
    const active = acceptStaged(AutoMovieKinematicsMotionDemand.trace({
      staging, outputs: [{ body: 0, links: null, channels: null, from: 0, to: 1 }], reads,
    }));
    assert.ok(active.unknowns.length > 0);
    const restored = acceptStaged(AutoMovieKinematicsMotionDemand.trace({
      staging, outputs: [], reads: { ...reads, get roots() { ++visits; return reads.roots; } },
    }));
    assert.equal(visits, 0);
    assert.deepEqual(restored, result);
  });

  test("nothing read needs nothing but what is judged", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const { unknowns, statements, unread } = trace({ ...declared, statements: declared.statements.filter(({ type }) => type !== "condition") }, []);
      assert.deepEqual([unknowns.length, statements.length], [0, 0]);
      assert.ok(unread.length > 0);
    }
    const judged = trace(EXCAVATOR_DIGS_STAGING, []);
    assert.ok(named(judged, judged.statements).includes("within-strength"));
    // The effort of one joint follows from everything that hangs on it and bears it.
    assert.deepEqual(joints(judged, 1), ["boom", "bucket", "slew", "stick"]);
  });
});

/** One link of each rig, the joints on its way to the root and another link that lies on another way. */
const WAYS: readonly { readonly rig: IAutoMovieRig; readonly link: string; readonly way: readonly string[]; readonly beside: string }[] = [
  { rig: TWO_LEGGED_RIG, link: "forearm", way: ["forearm", "upper-arm"], beside: "left-foot" },
  { rig: FOUR_LEGGED_RIG, link: "hind-left-lower", way: ["hind-left-lower", "hind-left-upper"], beside: "fore-right-lower" },
  { rig: EXCAVATOR_RIG, link: "stick", way: ["boom", "slew", "stick"], beside: "bucket" },
];

describe("What one link needs", (): void => {
  /** A rig alone for ten seconds, without weight, so that no balance is asked. */
  const stage = (rig: IAutoMovieRig, statements: readonly IAutoMovieStagingStatement[], more: Partial<IAutoMovieStaging> = {}): IAutoMovieStaging => ({
    type: "staging", id: "alone", tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: 0, z: 0 }, clearance: null,
    end: instant("last"),
    bodies: [{ id: "one", rig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
    statements: [
      { type: "instant", id: "first", at: { type: "second", second: 2 } },
      { type: "instant", id: "second", at: { type: "second", second: 6 } },
      { type: "instant", id: "last", at: { type: "second", second: 10 } },
      ...statements,
    ],
    ...more,
  });
  const reach = (id: string, link: string, at: string, required?: boolean): IAutoMovieStagingStatement => ({
    type: "goal", id, when: { type: "moment", at: instant(at) }, ...(required === undefined ? {} : { required }),
    aim: { type: "frame", in: { type: "world" }, frame: { type: "body", body: "one", frame: link } },
  });
  const show = (rig: IAutoMovieRig, link: string): AutoMovieKinematicsMotionDemand.IOutput => {
    const { links } = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
    return { body: 0, links: Int32Array.of(links.findIndex(({ id }) => id === link)), channels: Int32Array.of(), from: 0, to: 1 };
  };

  test("the joints on its way to the root and no other", (): void => {
    for (const { rig, link, way } of WAYS) {
      const found = trace(stage(rig, []), [show(rig, link)]);
      assert.deepEqual(joints(found, 0), way);
      assert.ok(found.unknowns.every(({ unknown }) => unknown.root));
      assert.deepEqual(found.unknowns.map(({ from, to }) => [from, to]), [[0, 1]]);
    }
  });

  test("a wish on another way does not count, and one that moves a joint of its way does", (): void => {
    for (const { rig, link, way, beside } of WAYS) {
      const still = { ...reach("beside", beside, "first"), roots: [] } as IAutoMovieStagingStatement;
      const apart = trace(stage(rig, [still]), [show(rig, link)]);
      // The bucket hangs on the stick, and all other pairs meet at the root alone.
      assert.equal(named(apart, apart.unread).includes("beside"), beside !== "bucket");
      const own = trace(stage(rig, [reach("own", link, "first")]), [show(rig, link)]);
      assert.ok(named(own, own.statements).includes("own"));
      assert.deepEqual(joints(own, 0), way);
    }
  });

  test("two wishes that share only each other fall together, unless one has to be judged", (): void => {
    for (const { rig, link, beside } of WAYS) {
      const pair = (required?: boolean): ReturnType<typeof trace> =>
        trace(stage(rig, [reach("a", link, "first", required), reach("b", beside, "second")]), []);
      const none = pair();
      assert.deepEqual(named(none, none.unread).filter((id) => id === "a" || id === "b"), ["a", "b"]);
      assert.equal(none.unknowns.length, 0);
      const both = pair(true);
      // Both let the root move, so the second one can change what the first one needs.
      assert.deepEqual(named(both, both.statements).filter((id) => id === "a" || id === "b"), ["a", "b"]);
    }
  });

  test("a value that is kept from an earlier moment needs that moment", (): void => {
    for (const { rig, link, way, beside } of WAYS) {
      const held: IAutoMovieFrameReference = { type: "held", frame: { type: "body", body: "one", frame: beside }, at: instant("first") };
      const goal: IAutoMovieStagingStatement = {
        type: "goal", id: "back", when: { type: "moment", at: instant("second") }, roots: [],
        aim: { type: "frame", in: held, frame: { type: "body", body: "one", frame: link } },
      };
      const found = trace(stage(rig, [goal]), [show(rig, link)]);
      const { statements } = found.staging;
      const first: number = statements.find(({ address }) => address.path.at(-1) === "first")!.from;
      const kept = found.unknowns.filter(({ from, to }) => from === to && found.staging.moments[from]!.second === found.staging.moments[first]!.second);
      const names: ReadonlySet<string> = new Set(kept.flatMap(({ unknown }) => [...unknown.coordinates].map((one) => found.staging.bodies[0]!.rig.coordinates[one]!.of)));
      assert.ok(names.has(beside), beside);
      assert.ok(way.every((joint) => joints(found, 0).includes(joint)));
    }
  });

  test("where a balance is asked every joint counts that could be told in the centre", (): void => {
    for (const { declared, body } of [{ declared: PERSON_LIFTS_STAGING, body: 1 }, { declared: HORSE_TROTS_STAGING, body: 1 }, { declared: EXCAVATOR_DIGS_STAGING, body: 1 }]) {
      const statements = declared.statements.filter(({ type }) => type !== "condition");
      const output = { body, links: Int32Array.of(0), channels: null, from: 0, to: 1 };
      const weighed = trace({ ...declared, statements }, [output]);
      const { rig } = weighed.staging.bodies[body]!;
      const rested: ReadonlySet<number> = rest(rig, weighed.staging.staging.tolerance.distance / 10);
      const heavy: readonly string[] = [...new Set(rig.coordinates.filter((_, index) => !rested.has(index)).map(({ of }) => of))].sort();
      assert.ok(heavy.length > 3);
      assert.deepEqual(joints(weighed, body), heavy);
    }
  });
});

describe("Joints that a mass may read at rest", (): void => {
  /** A rig with several small links at the end of its longest chain, of which none can be told. */
  const furnish = (rig: IAutoMovieRig, on: string): IAutoMovieRig => ({
    ...rig,
    symmetries: [],
    links: [...rig.links,...[0, 1, 2, 3].map((index) => ({
      id: `small-${index}`, solids: [],
      mass: { mass: 0.02 * (index + 1), centre: { x: 0, y: -0.02, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } },
    }))],
    joints: [...(rig.joints ?? []), ...[0, 1, 2, 3].map((index) => ({
      id: `small-${index}`, parent: on, child: `small-${index}`, frame: { position: { x: 0.02 * index, y: -0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes" as const, axes: [{ id: "bend", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: { least: -10, most: 90 }, rest: 0 }] },
    }))],
  });
  const centreOf = (rig: IAutoMovieResolvedRig, values: Float64Array): IAutoMovieVector3 => {
    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {}, pose: { body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, velocity: null, rates: null, values },
    }));
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let totalMass: number = 0;
    for (const [link, { id }] of rig.links.entries()) {
      const { mass, centre } = rig.rig.links.find((one) => one.id === id)!.mass!;
      const [x, y, z, a, b, c, w] = Array.from(frames.subarray(7 * link, 7 * link + 7)) as [number, number, number, number, number, number, number];
      const axis: IAutoMovieVector3 = { x: a, y: b, z: c };
      const across: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(axis, centre), 2);
      const turned: IAutoMovieVector3 = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.addScaled(centre, across, w), AutoMovieGeometryVector3.cross(axis, across));
      sum = AutoMovieGeometryVector3.addScaled(sum, AutoMovieGeometryVector3.add({ x, y, z }, turned), mass);
      totalMass += mass;
    }
    return AutoMovieGeometryVector3.scale(sum, 1 / totalMass);
  };

  test("move the centre by less than was allowed in every drawn pose", (): void => {
    let state: number = 7;
    const draw = (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    };
    for (const { rig: plain, link } of WAYS) {
      const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: furnish(plain, link) }));
      for (const within of [1e-6, 5e-5, 5e-4, 0.05]) {
        const rested: ReadonlySet<number> = rest(rig, within);
        for (let turn: number = 0; turn < 50; ++turn) {
          const value = ({ least, most }: IAutoMovieResolvedCoordinate): number => {
            const [low, high] = [Math.max(least, -180), Math.min(most, 180)];
            return low + draw() * (high - low);
          };
          const values: Float64Array = Float64Array.from(rig.coordinates, value);
          const still: Float64Array = values.map((one, coordinate) => (rested.has(coordinate) ? rig.coordinates[coordinate]!.rest : one));
          assert.ok(AutoMovieGeometryVector3.distance(centreOf(rig, values), centreOf(rig, still)) <= within + 1e-12);
        }
      }
      assert.equal(rest(rig, 1e-9).size, 0);
      assert.equal(rest(rig, 5e-4).size, 0);
      // Without a mass and a solid nothing tells how far the centre goes.
      assert.equal(rest({ ...rig, rig: { ...rig.rig, links: rig.rig.links.map((one) => ({ ...one, mass: null, solids: [] })) } }, 1).size, 0);
    }
  });
});
