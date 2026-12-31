import { AutoMovieGeometryQuaternion, AutoMovieGeometryRandom, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRandom,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { askPose } from "../internal/test/askPose";
import { drawChain } from "../internal/test/drawChain";
import { stateBodies } from "../internal/test/stateBodies";
import { drawRig } from "../internal/test/drawRig";
import { measureApart } from "../internal/test/measureApart";
import { placeFrame } from "../internal/test/placeFrame";
import { readStaged } from "../internal/test/readStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsSolveOrder } from "./AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("Order of solving", (): void => {
  const relations = (staging: IAutoMovieResolvedStaging): Int32Array =>
    Int32Array.from(staging.statements.flatMap((one, index) => (one.statement.type === "relation" ? [index] : [])));
  const order = (staging: IAutoMovieResolvedStaging, more: Partial<AutoMovieKinematicsSolveOrder.IProps> = {}): IAutoMovieResolvedOrder =>
    acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), active: relations(staging), open: null, rows: new Int32Array(), ...more,
    }));
  const numbers = (staging: IAutoMovieResolvedStaging, ids: readonly string[]): Int32Array =>
    Int32Array.from(ids, (id) => staging.statements.findIndex((one) => one.address.path.at(-1) === id));
  /** What each body has without its root, as if a movement of the mass had placed it. */
  const joints = (staging: IAutoMovieResolvedStaging): readonly IAutoMovieResolvedPart.IUnknown[] =>
    staging.bodies.map((body, index) => ({ body: index, root: false, coordinates: Int32Array.from(body.rig.coordinates, (_, number) => number) }));

  test.each([8, 16])("one requested hinge among %i independent limbs keeps only its live rows", (count) => {
    const siblings = Array.from({ length: count }, (_, i) => i + 1);
    for (const mode of ["single", "coupled", "required", "whole", "single"]) {
      const chain = drawChain("panel", siblings.map(() => ({ length: 0.1 })));
      const rig: IAutoMovieRig = {
        ...chain,
        joints: chain.joints!.map((joint) => ({ ...joint, parent: "base" })),
        couplings: mode !== "coupled" ? [] : [{
          type: "sum", id: "geared", range: { least: 0, most: 0 },
          terms: [{ coordinate: { of: "joint-1" }, factor: 1 }, { coordinate: { of: "joint-2" }, factor: -1 }],
        }],
      };
      const scene = stateBodies({
        bodies: [{ rig, fixed: true }],
        statements: siblings.map((i) => ({
          type: "goal", id: "set-" + i, when: { type: "moment", at: { type: "instant", id: "start" } },
          ...(mode === "required" && i === 2 ? { required: true } : {}),
          aim: {
            type: "measure", within: { least: 15, most: 15 },
            measure: { type: "coordinate", coordinate: { body: "panel", of: "joint-" + i } },
          },
        })),
      });
      const { staging } = scene;
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const link = staging.bodies[0]!.rig.links.findIndex(({ id }) => id === "link-1");
      const demand = acceptStaged(AutoMovieKinematicsMotionDemand.trace({
        staging, reads,
        outputs: [{ body: 0, links: mode === "whole" ? null : Int32Array.of(link), channels: null, from: 0, to: 1 }],
      }));
      const active = numbers(staging, siblings.map((i) => "set-" + i));
      const selected = order(staging, { reads, active, demand });
      const rows = selected.parts.flatMap(({ statements }) => Array.from(statements)).sort((a, b) => a - b);
      const wanted = mode === "whole" ? count : mode === "single" ? 1 : 2;
      assert.deepEqual([...demand.statements].filter((i) => active.includes(i)), [...active.slice(0, wanted)], mode);
      assert.deepEqual(rows, [...active.slice(0, wanted)], mode);
      assert.equal(selected.parts.length, mode === "coupled" ? 1 : wanted);
      let columns = 0;
      for (const part of selected.parts) {
        const unknowns = part.unknowns.flatMap((one) => [...one.coordinates]);
        columns += unknowns.length;
        const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(scene, { part })));
        assert.equal(solved.stopped, "settled");
        assert.ok(solved.answers.every(({ outcome }) => outcome.type === "met"));
        for (const coordinate of unknowns)
          assert.ok(Math.abs(solved.pose.bodies[0]!.values[coordinate]! - 15) < 1e-8);
      }
      assert.equal(columns, wanted);
    }
  });

  test("a body that is held whole follows without a solve, unless it has to share a miss", (): void => {
    const declared: IAutoMovieStaging = {
      ...PERSON_LIFTS_STAGING,
      statements: PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        statement.id === "holds" && statement.type === "relation" ? { ...statement, hold: {} } : statement),
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const [left, right, holds] = numbers(staging, ["left-stands", "right-stands", "holds"]);
    assert.ok(left !== undefined && right !== undefined && holds !== undefined);
    const active = Int32Array.of(left, right, holds);
    const free = order(staging, { active });
    assert.deepEqual(free.carried, [{ body: 2, statement: holds }]);
    assert.ok(free.parts.every((part) => part.unknowns.every((one) => one.body !== 2)));
    const shared = order(staging, { active, rows: Int32Array.of(holds) });
    assert.equal(shared.carried.length, 0);
    assert.equal(shared.parts.length, 1);
    // Without the contact with the ground nobody bears the other, so nobody carries.
    assert.equal(order(staging, { active: Int32Array.of(holds) }).carried.length, 0);
  });

  test("a goal for a thing that is carried moves the one who carries it", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING,
      statements: PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        (statement.id === "holds" && statement.type === "relation" ? { ...statement, hold: {} } : statement)),
    }));
    const active = numbers(staging, ["left-stands", "right-stands", "holds", "high"]);
    const { parts, carried } = order(staging, { active });
    assert.equal(carried.length, 1);
    assert.equal(parts.length, 1);
    assert.deepEqual(parts[0]?.unknowns.map((one) => one.body), [1]);
    assert.deepEqual([...parts[0]?.statements ?? []], [active[0], active[1], active[3]]);
    // With the root given the arm has a part of its own, and the legs have one each.
    assert.equal(order(staging, { active, open: [...joints(staging), { body: 2, root: true, coordinates: new Int32Array() }] }).parts.length, 3);
  });

  test("a thing on a known way is a movement of its own when two bear it, and a force when one does", (): void => {
    const [ground, person, crate] = PERSON_LIFTS_STAGING.bodies;
    assert.ok(ground && person && crate);
    const { location } = PERSON_LIFTS_STAGING;
    const start = { type: "instant" as const, id: "start" };
    const during = { type: "interval" as const, from: start, to: null };
    const bears = (body: string): readonly IAutoMovieStagingStatement[] => [
      ...["left", "right"].map((side): IAutoMovieStagingStatement => ({
        type: "relation", id: `${body}-${side}`, location, during, meet: "surfaces",
        a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body, frame: `${side}-sole` },
      })),
      {
        type: "relation", id: `${body}-bears`, location, during, meet: "frames", hold: {},
        a: { type: "body", body: "crate", frame: "handle" }, b: { type: "body", body, frame: "palm" },
      },
    ];
    const masses = (bearers: readonly string[], known: boolean): readonly (readonly number[])[] => {
      const staging = acceptStaged(readStaged({
        ...PERSON_LIFTS_STAGING, end: { ...start, offset: 1 },
        bodies: [ground, crate, ...bearers.map((id, index) => ({
          ...person, id, start: { in: { type: "world" as const }, place: { position: { x: index, y: 1.42, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        }))],
        statements: [
          { type: "instant", id: "start", location, at: { type: "second", second: 0 } },
          ...(known ? [{
            type: "base" as const, id: "way", location, body: "crate", during, keys: [], pace: { type: "keyed" as const },
            root: { in: { type: "world" as const }, keys: [{ at: start, place: { position: { x: 0, y: 1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }] },
          }] : []),
          ...bearers.flatMap(bears),
        ],
      }));
      return order(staging, { active: Int32Array.from(staging.statements.keys()) }).masses.map((bodies) => [...bodies]);
    };
    assert.deepEqual(masses(["one", "two"], true), [[1], [2], [3]]);
    assert.deepEqual(masses(["one"], true), [[2]]);
    assert.deepEqual(masses(["one", "two"], false), [[1], [2], [3]]);
    assert.deepEqual(masses(["one"], false), [[1, 2]]);
  });

  test("other names give the same parts", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const renamed: string = PERSON_LIFTS_STAGING.bodies.reduce((text: string, { id }, index: number): string =>
      text.replaceAll(`"${id}"`, `"k${index}q"`), JSON.stringify(PERSON_LIFTS_STAGING));
    assert.deepEqual(order(acceptStaged(readStaged(JSON.parse(renamed) as IAutoMovieStaging))), order(staging));
  });

  test("a part stands behind those that it takes from, and masses that hold each other move together", (): void => {
    const { parts, masses } = order(acceptStaged(readStaged(PERSON_LIFTS_STAGING)));
    parts.forEach((part, index) => part.after.forEach((before) => assert.ok(before < index)));
    assert.ok(masses.some((bodies) => bodies.includes(1) && bodies.includes(2)));
  });

  test("every active statement is in exactly one place, with open and with known roots", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
      for (const open of [null, joints(staging)]) {
        const { parts, carried, given } = order(staging, { open });
        const found: readonly number[] = [...parts.flatMap((part) => [...part.statements]), ...carried.map((one) => one.statement), ...given];
        assert.deepEqual([...found].sort((a, b) => a - b), [...relations(staging)]);
        const unknowns: readonly string[] = parts.flatMap((part) => part.unknowns.flatMap((one) =>
          [...(one.root ? ["root"] : []), ...one.coordinates].map((name) => `${one.body}:${name}`)));
        assert.equal(new Set(unknowns).size, unknowns.length);
      }
    }
  });

  test("a root that is known lets the chains behind it fall apart", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const active = relations(staging).filter((one) => staging.statements[one]?.address.path.at(-1)?.endsWith("-stands"));
    assert.equal(order(staging, { active }).parts.length, 1);
    assert.equal(order(staging, { active, open: joints(staging) }).parts.length, 2);
  });

  test("the order in which statements are listed changes nothing", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    assert.deepEqual(order(staging, { active: relations(staging).reverse() }), order(staging));
  });

  test("two branches share a solve only while their common hinge is free", (): void => {
    const { staging } = relateBodies({
      bodies: [{ rig: drawRig([-1, 0, 1, 1]), fixed: true }, { rig: drawRig([-1]), id: "held" }],
      end: 1,
      relations: [
        { id: "a", a: on(-1, -1), b: on(0, 2) },
        { id: "b", a: on(-1, -1), b: on(0, 3) },
        { id: "held", a: on(0, 0), b: on(1, 0), lead: 1 },
      ],
    });
    const solve = (active: number[], free: boolean) => {
      const { parts, given, carried } = order(staging, {
        active: Int32Array.from(active),
        open: [
          { body: 0, root: false, coordinates: free ? Int32Array.of(0, 1, 2) : Int32Array.of(1, 2) },
          { body: 1, root: true, coordinates: new Int32Array() },
        ],
      });
      assert.deepEqual([...given], []);
      assert.deepEqual(carried, active.includes(2) ? [{ body: 1, statement: 2 }] : []);
      return parts.map(({ statements, unknowns, after }) => [
        [...statements], unknowns.map(({ body, root, coordinates }) => [body, root, [...coordinates]]), [...after],
      ]);
    };
    for (const free of [false, true]) {
      const a = solve([0], free);
      const b = solve([1], free);
      assert.deepEqual(a, [[[0], [[0, false, free ? [0, 1] : [1]]], []]]);
      assert.deepEqual(b, [[[1], [[0, false, free ? [0, 2] : [2]]], []]]);
      assert.deepEqual(solve([2], free), []);
      const both = free ? [[[0, 1], [[0, false, [0, 1, 2]]], []]] : [...a, ...b];
      for (const active of [[0, 1], [1, 0], [0, 1, 2], [2, 1, 0]])
        assert.deepEqual(solve(active, free), both);
    }
  });

  test("two bodies that share nothing are apart", (): void => {
    const [ground, person] = PERSON_LIFTS_STAGING.bodies;
    assert.ok(ground && person);
    const bodies = [ground, person, { ...person, id: "other", start: { ...person.start, in: { type: "world" as const }, place: { position: { x: 5, y: 1.42, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }];
    const stands = PERSON_LIFTS_STAGING.statements.flatMap((statement): readonly IAutoMovieStagingStatement[] => {
      if (statement.type === "instant") return [statement];
      if (statement.type !== "relation" || !statement.id.endsWith("stands")) return [];
      const frame: string = `${statement.id.split("-")[0]}-sole`;
      return [statement, { ...statement, id: `other-${statement.id}`, b: { type: "body", body: "other", frame } }];
    });
    const { parts, masses } = order(acceptStaged(readStaged({ ...PERSON_LIFTS_STAGING, bodies, statements: stands })));
    assert.equal(parts.length, 2);
    assert.equal(masses.length, 2);
  });

  test("a goal that nobody reads is not solved, unless it is required or moves a body that is read", (): void => {
    // The second goal of a body lets its limb move alone, so the first one does not hang on it.
    const bodies = [
      { rig: TWO_LEGGED_RIG, link: "forearm", beside: "left-foot" },
      { rig: FOUR_LEGGED_RIG, link: "hind-left-lower", beside: "fore-right-lower" },
      { rig: EXCAVATOR_RIG, link: "stick", beside: "stick" },
    ];
    const at = { type: "instant" as const, id: "at" };
    const world = { type: "world" as const };
    const solved = (outputs: readonly { readonly body: number; readonly link?: string }[], required: string = ""): readonly string[] => {
      const reach = (id: string, body: number, frame: string): IAutoMovieStagingStatement => ({
        type: "goal", id, when: { type: "moment", at }, roots: [], required: id === required,
        aim: { type: "frame", in: world, frame: { type: "body", body: `b${body}`, frame } },
      });
      const staging = acceptStaged(readStaged({
        type: "staging", id: "apart", tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: 0, z: 0 }, clearance: null, end: at,
        bodies: bodies.map(({ rig }, body) => ({
          id: `b${body}`, rig, start: { in: world, place: { position: { x: 10 * body, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        })),
        statements: [
          { type: "instant", id: "at", at: { type: "second", second: 2 } },
          ...bodies.flatMap(({ link, beside }, body) => [reach(`goal-${body}`, body, link), reach(`beside-${body}`, body, beside)]),
        ],
      }));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const demand = acceptStaged(AutoMovieKinematicsMotionDemand.trace({
        staging, reads,
        outputs: outputs.map(({ body, link }) => ({
          body, links: link === undefined ? null : Int32Array.of(staging.bodies[body]!.rig.links.findIndex(({ id }) => id === link)),
          channels: Int32Array.of(), from: 0, to: 1,
        })),
      }));
      const active = Int32Array.from(staging.statements.keys()).filter((one) => staging.statements[one]!.statement.type === "goal");
      const { parts, given } = order(staging, { reads, active, demand });
      assert.equal(given.length, 0);
      return parts.flatMap(({ statements }) => Array.from(statements, (one) => staging.statements[one]!.address.path.at(-1)!)).sort();
    };
    for (const body of bodies.keys()) assert.deepEqual(solved([{ body }]), [`beside-${body}`, `goal-${body}`]);
    assert.deepEqual(solved([]), []);
    // A required goal is judged where nobody looks, so what else moves its body counts as well.
    assert.deepEqual(solved([{ body: 0 }], "goal-1"), ["beside-0", "beside-1", "goal-0", "goal-1"]);
    // Nothing of the foot is seen, but it belongs to the body whose forearm is.
    assert.deepEqual(solved([{ body: 0, link: "forearm" }]), ["beside-0", "goal-0"]);
  });

  test("two that hold one share it, and each has a part of its own once its way is known", (): void => {
    const chain: IAutoMovieRig = drawRig([-1, 0, 1, 2, 3, 4, 5]);
    const { staging } = relateBodies({
      bodies: [{ rig: chain, id: "one", fixed: true }, { rig: chain, id: "two", fixed: true }, { rig: drawRig([-1]), id: "held" }], end: 1,
      relations: [{ id: "first", a: on(0, 6), b: on(2, 0) }, { id: "second", a: on(1, 6), b: on(2, 0) }],
    });
    const { parts, carried, shared } = order(staging);
    assert.deepEqual(parts.map(shapeOf), [[[0, 1], [[0, false, 6], [1, false, 6], [2, true, 0]], []]]);
    assert.deepEqual(carried, []);
    assert.deepEqual(shared.map((one) => [one.body, ...one.statements]), [[2, 0, 1]]);
    const known = order(staging, { open: joints(staging) });
    assert.deepEqual(known.parts.map(shapeOf), [[[0], [[0, false, 6]], []], [[1], [[1, false, 6]], []]]);
    assert.deepEqual(known.shared, []);
  });

  test("what lies in what is carried comes behind its carrier, however the bodies are listed", (): void => {
    const { staging } = relateBodies({
      bodies: ["inner", "outer", "base"].map((id) => ({ rig: drawRig([-1]), id })), end: 1,
      relations: [{ id: "in", a: on(1, 0), b: on(0, 0) }, { id: "on", a: on(1, 0), b: on(2, 0) }, { id: "stands", a: on(-1, -1), b: on(2, 0) }],
    });
    const { parts, carried, given, masses } = order(staging);
    assert.deepEqual(carried, [{ body: 2, statement: 2 }, { body: 1, statement: 1 }, { body: 0, statement: 0 }]);
    assert.deepEqual([parts.length, given.length, masses.length], [0, 0, 0]);
  });

  test("two relations to one link are one bearer, to two links they share", (): void => {
    const held = (link: number): IAutoMovieResolvedOrder => order(relateBodies({
      bodies: [{ rig: drawRig([-1, 0, 0]), id: "bearer", fixed: true }, { rig: drawRig([-1]), id: "held" }], end: 1,
      relations: [{ id: "first", a: on(0, 1), b: on(1, 0) }, { id: "second", a: on(0, link), b: on(1, 0) }],
    }).staging);
    const one = held(1);
    assert.deepEqual(one.carried, [{ body: 1, statement: 0 }]);
    assert.deepEqual([one.parts.length, ...one.given], [0, 1]);
    const two = held(2);
    assert.deepEqual([two.carried.length, two.shared.length], [0, 1]);
    assert.deepEqual(two.parts.map(shapeOf), [[[0, 1], [[0, false, 2], [1, true, 0]], []]]);
  });

  test("two bodies that lead each other are one part, without the joints that only lead", (): void => {
    const both = (meet: "frames" | "surfaces"): IAutoMovieResolvedOrder => order(relateBodies({
      bodies: ["one", "two"].map((id) => ({ rig: drawRig([-1, 0]), id })), end: 1,
      relations: [{ id: "first", a: on(0, 1), b: on(1, 0), lead: 1, meet }, { id: "second", a: on(0, 0), b: on(1, 1), lead: 0, meet }],
    }).staging);
    assert.deepEqual(both("surfaces").parts.map(shapeOf), [[[0, 1], [[0, true, 0], [1, true, 0]], []]]);
    // If one of them is carried by the other, no root is left that changes what is between them.
    const { carried, parts, given } = both("frames");
    assert.deepEqual([carried, parts.length, ...given], [[{ body: 0, statement: 1 }], 0, 0]);
  });

  test("what a rig ties is solved together, as far as it may move", (): void => {
    const tied = (rig: IAutoMovieRig, links: readonly number[], coordinates: readonly number[]): readonly unknown[] => order(relateBodies({
      bodies: [{ rig, fixed: true }], end: 1, relations: links.map((link) => ({ id: `at-${link}`, a: on(-1, -1), b: on(0, link) })),
    }).staging, { open: [{ body: 0, root: false, coordinates: Int32Array.from(coordinates) }] }).parts.map(shapeOf);
    const narrowed: IAutoMovieRig = drawRig([-1, 0, 0], (link) => (link === 1
      ? { rangeBy: { coordinate: { of: "j2" }, rows: [{ at: 0, least: -40, most: 10 }, { at: 40, least: -40, most: 40 }] } } : {}));
    assert.deepEqual(tied(drawRig([-1, 0, 0]), [1, 2], [0, 1]), [[[0], [[0, false, 1]], []], [[1], [[0, false, 1]], []]]);
    assert.deepEqual(tied(narrowed, [1, 2], [0, 1]), [[[0, 1], [[0, false, 2]], []]]);
    assert.deepEqual(tied(narrowed, [1, 2], [0]), [[[0], [[0, false, 1]], []]]);
    const closed: IAutoMovieRig = { ...drawRig([-1, 0, 1, 0]), couplings: [{ type: "loop", id: "pin", a: "l2", b: "l3", hold: { turnX: { type: "open" } } }] };
    assert.deepEqual(tied(closed, [2], [1, 2]), [[[0], [[0, false, 2]], []]]);
  });

  test("a body that is a target is settled before the one that goes to it, unless both go", (): void => {
    const [ground, person] = PERSON_LIFTS_STAGING.bodies;
    assert.ok(ground && person);
    const { location } = PERSON_LIFTS_STAGING;
    const start = { type: "instant" as const, id: "start" };
    const during = { type: "interval" as const, from: start, to: null };
    const palm = (body: string) => ({ type: "body" as const, body, frame: "palm" });
    const goes = (id: string, body: string, to: string): IAutoMovieStagingStatement => ({
      type: "goal", id, location, when: { type: "moment", at: start }, aim: { type: "frame", in: palm(to), frame: palm(body), hold: {} },
    });
    const solve = (more: readonly IAutoMovieStagingStatement[]): readonly unknown[] => {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
        ...PERSON_LIFTS_STAGING, end: { ...start, offset: 1 },
        bodies: [ground, ...["one", "two"].map((id, index) => ({
          ...person, id, start: { in: { type: "world" as const }, place: { position: { x: index, y: 1.42, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        }))],
        statements: [
          { type: "instant", id: "start", location, at: { type: "second", second: 0 } },
          ...["one", "two"].map((body): IAutoMovieStagingStatement => ({
            type: "relation", id: `${body}-stands`, location, during, meet: "surfaces",
            a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body, frame: "left-sole" },
          })),
          ...more,
        ],
      }));
      return order(staging, { active: numbers(staging, ["one-stands", "two-stands", ...more.map(({ id }) => id)]) }).parts
        .map(({ unknowns, after }) => [unknowns.map((one) => [one.body, one.root, one.coordinates.length]), [...after]]);
    };
    assert.deepEqual(solve([goes("goes", "two", "one")]), [[[[1, true, 7]], []], [[[2, true, 11]], [0]]]);
    const together: readonly unknown[] = [[[[1, true, 11], [2, true, 11]], []]];
    assert.deepEqual(solve([goes("goes", "two", "one"), goes("comes", "one", "two")]), together);
    assert.deepEqual(solve([goes("goes", "two", "one"), {
      type: "relation", id: "joins", location, during, meet: "frames", hold: {}, a: palm("one"), b: palm("two"),
    }]), together);
  });

  test("a staging whose statements are shuffled has the same parts", (): void => {
    const parts = (declared: IAutoMovieStaging): readonly string[] => {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
      return order(staging, { open: joints(staging) }).parts.map(({ statements, unknowns }) => JSON.stringify([
        Array.from(statements, (one) => staging.statements[one]!.address.path.join("/")).sort(),
        unknowns.map((one) => [one.body, one.root, ...one.coordinates]),
      ])).sort();
    };
    const { statements } = PERSON_LIFTS_STAGING;
    const expected: readonly string[] = parts(PERSON_LIFTS_STAGING);
    const pick = drawing("shuffles");
    for (let round: number = 0; round < 100; ++round) {
      const rest: IAutoMovieStagingStatement[] = [...statements];
      assert.deepEqual(parts({ ...PERSON_LIFTS_STAGING, statements: statements.map(() => rest.splice(pick(rest.length), 1)[0]!) }), expected);
    }
  });

  test("random parts are independent of each other, as small as that allows and in their order", (): void => {
    const pick = drawing("parts");
    const float = (size: number): number => (pick(2001) / 1000 - 1) * size;
    const vector = (size: number): IAutoMovieVector3 => ({ x: float(size), y: float(size), z: float(size) });
    const place = (): IAutoMovieRigidTransform => ({ position: vector(1), rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(2)) });
    const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const count = { carried: 0, after: 0 };
    for (let round: number = 0; round < 200; ++round) {
      const sizes: readonly number[] = [1 + pick(8), 1 + pick(8), 1 + pick(8)];
      const frame = (): IAutoMovieResolvedFrame => {
        const body: number = pick(4) - 1;
        return { ...on(body, body < 0 ? -1 : pick(sizes[body]!)), transform: place() };
      };
      const { staging } = relateBodies({
        bodies: sizes.map((size, body) => ({ id: `b${body}`, rig: drawRig(Array.from({ length: size }, (_, link) => (link === 0 ? -1 : pick(link)))) })), end: 1,
        relations: Array.from({ length: 1 + pick(6) }, (_, index) => {
          const lead: 0 | 1 | undefined = ([undefined, undefined, 0, 1] as const)[pick(4)];
          return { id: `r${index}`, a: frame(), b: frame(), meet: pick(3) === 0 ? "surfaces" as const : "frames" as const, ...(lead === undefined ? {} : { lead }) };
        }),
      });
      const { statements } = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const all: Int32Array = relations(staging);

      // Without a carried body two statements are in one part exactly when each can be reached from the other.
      const plain: IAutoMovieResolvedOrder = order(staging, { rows: all });
      assert.deepEqual(plain.carried, []);
      const own: readonly ReadonlySet<string>[] = statements.map(({ may }) => new Set(may.flatMap(namesOf)));
      const direct: readonly (readonly boolean[])[] = statements.map(({ unknowns }) =>
        own.map((moved) => unknowns.flatMap(namesOf).some((name) => moved.has(name))));
      const reached: boolean[][] = direct.map((row) => [...row]);
      reached.forEach((_, by) => reached.forEach((row) => reached.forEach((_one, to) => { if (row[by]! && reached[by]![to]!) row[to] = true; })));
      const moving: readonly number[] = [...all].filter((one) => own[one]!.size > 0);
      assert.deepEqual([...plain.given], [...all].filter((one) => own[one]!.size === 0));
      const partOf = (statement: number): number => plain.parts.findIndex((part) => part.statements.includes(statement));
      for (const one of moving) for (const other of moving) assert.equal(partOf(one) === partOf(other), one === other || (reached[one]![other]! && reached[other]![one]!));
      plain.parts.forEach(({ after, statements: inside }, part) => assert.deepEqual([...after],
        Array.from(plain.parts.keys()).filter((before) => before !== part && [...inside].some((one) => [...plain.parts[before]!.statements].some((other) => direct[one]![other]!)))));

      for (const solved of [plain, order(staging)]) {
        count.carried += solved.carried.length;
        const measure = (roots: readonly IAutoMovieRigidTransform[], values: readonly Float64Array[]): readonly IAutoMovieRigidTransform[] => {
          const placed: IAutoMovieRigidTransform[] = [...roots];
          for (const { body, statement } of solved.carried) {
            const [a, b] = staging.statements[statement]!.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
            const [held, holder] = b.type === "fixed" && b.body === body ? [b, a] : [a, b];
            const local: IAutoMovieRigidTransform = placeFrame(staging, sizes.map(() => still), values, held);
            placed[body] = AutoMovieGeometryRigidTransform.prepareCompose(placeFrame(staging, placed, values, holder))(AutoMovieGeometryRigidTransform.prepareRelative(local)(still));
          }
          return staging.statements.map(({ frames }) => {
            const [first, second] = frames.map((one) => placeFrame(staging, placed, values, one));
            return AutoMovieGeometryRigidTransform.prepareRelative(first!)(second!);
          });
        };
        const roots: readonly IAutoMovieRigidTransform[] = sizes.map(place);
        const values: readonly Float64Array[] = sizes.map((size) => Float64Array.from({ length: size - 1 }, () => float(1)));
        const before: readonly IAutoMovieRigidTransform[] = measure(roots, values);
        solved.parts.forEach(({ unknowns, after }, part) => {
          count.after += after.length;
          for (const { body, root, coordinates } of unknowns) for (const coordinate of [...(root ? [-1] : []), ...coordinates]) {
            const moved: readonly IAutoMovieRigidTransform[] = measure(
              roots.map((one, number) => (coordinate < 0 && number === body ? place() : one)),
              values.map((row, number) => (number === body ? row.map((value, at) => (at === coordinate ? value + 0.5 : value)) : row)),
            );
            const changes = (statement: number): number => measureApart(before[statement]!, moved[statement]!);
            assert.ok([...solved.parts[part]!.statements].some((statement) => changes(statement) > 1e-6));
            solved.parts.forEach((other, number) => {
              if (number === part || other.after.includes(part)) return;
              for (const statement of other.statements) assert.ok(changes(statement) < 1e-9);
            });
          }
        });
      }
    }
    assert.ok(count.carried > 0 && count.after > 0);
  });

  test("one-shot order skips cache-key formatting and preserves edit/restore/fresh parity", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const active = relations(staging);
    let joinCalls: number = 0;
    const wrapInt32 = (arr: Int32Array): Int32Array =>
      new Proxy(arr, {
        get(target, prop) {
          if (prop === "join") ++joinCalls;
          const value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    const countedActive = wrapInt32(active);
    const countedRows = wrapInt32(new Int32Array());
    const initial = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active: countedActive, open: null, rows: countedRows,
    }));
    // One-shot public order must not format discarded cache keys via active.join()/rows.join().
    assert.equal(joinCalls, 0);

    // Edit open freedoms (fix roots) -> check fresh parity -> restore to null -> check initial parity.
    const edited = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active, open: joints(staging), rows: new Int32Array(),
    }));
    assert.ok(edited.parts.length >= initial.parts.length);
    const restored = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active, open: null, rows: new Int32Array(),
    }));
    assert.deepEqual(restored, initial);
  });

  /** A frame in the middle of a link, or that of the world for body -1. */
  function on(body: number, link: number): Extract<IAutoMovieResolvedFrame, { readonly type: "fixed" }> {
    return { type: "fixed", body, link, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }

  /** The statements of a part, how much of each body it moves, and the parts before it. */
  function shapeOf({ statements, unknowns, after }: IAutoMovieResolvedPart): readonly unknown[] {
    return [[...statements], unknowns.map((one) => [one.body, one.root, one.coordinates.length]), [...after]];
  }

  function namesOf({ body, root, coordinates }: IAutoMovieResolvedPart.IUnknown): readonly string[] {
    return [...(root ? [`${body}:root`] : []), ...Array.from(coordinates, (one) => `${body}:${one}`)];
  }

  /** Whole numbers from 0 to below a count, the same in every run. */
  function drawing(name: string): (count: number) => number {
    const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed(name));
    let drawn: number = 0;
    return (count) => Math.floor(count * random.float(drawn++));
  }
});
