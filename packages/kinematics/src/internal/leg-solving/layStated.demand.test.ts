import type { IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { standCurve } from "../curve-writing/standCurve";
import { carryRoots } from "../root-carrying/carryRoots";
import { layBase } from "../root-carrying/layBase";
import { layStated } from "../root-carrying/layStated";
import { resolveDemand } from "../staging-playing/resolveDemand";
import { playSteps } from "./playSteps";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPasses } from "./IPasses";

const STILL_ROT = { x: 0, y: 0, z: 0, w: 1 };
const PLACE_0 = { position: { x: 0, y: 0, z: 0 }, rotation: STILL_ROT };

function demandFor(bodies: readonly number[]): AutoMovieKinematicsMotionDemand.IDemand {
  return {
    unknowns: bodies.map((body) => ({
      unknown: { body, root: true, coordinates: new Int32Array(0) },
      from: 0,
      to: 1,
    })),
    statements: new Int32Array(0),
    unread: new Int32Array(0),
  };
}

function buildIndependentRootStaging(count: number): IAutoMovieStaging {
  const rig = drawRig([-1]);
  return {
    ...TRIAL_SETTING,
    id: `demand-roots-${count}`,
    end: atMoment("end"),
    bodies: Array.from({ length: count }, (_, i) =>
      placeBody(`body-${i}`, { ...rig, id: `body-${i}` }, { place: PLACE_0 }, false)),
    statements: [
      momentAt("begin", 0),
      momentAt("end", 1),
      ...Array.from({ length: count }, (_, i) => ({
        type: "base" as const,
        id: `move-${i}`,
        body: `body-${i}`,
        during: spanOf(atMoment("begin"), atMoment("end")),
        pace: { type: "keyed" as const },
        keys: [],
        root: {
          in: { type: "world" as const },
          keys: [
            { at: atMoment("begin"), place: PLACE_0 },
            {
              at: atMoment("end"),
              place: { position: { x: i + 1, y: 0, z: 0 }, rotation: STILL_ROT },
            },
          ],
        },
      })),
    ],
  };
}

describe("layStated demand forwarding", (): void => {
  test.each([8, 16])("forwards timed.demand to passes.layBase across %i independent bodies", (count): void => {
    const timed = timeStaging(buildIndependentRootStaging(count));
    const full = layStated(timed);
    assert.equal(full.stated.filter((piece) => piece.place !== null).length, count);

    const seenDemands: (AutoMovieKinematicsMotionDemand.IDemand | null | undefined)[] = [];
    const countingPasses: IPasses = {
      ...timed.passes,
      layBase: (unit, props) => {
        seenDemands.push((props as { readonly demand?: AutoMovieKinematicsMotionDemand.IDemand | null }).demand);
        return timed.passes.layBase(unit, props);
      },
    };
    const oneDemand = demandFor([0]);
    const filtered = layStated({
      ...timed,
      passes: countingPasses,
      demand: oneDemand,
    });

    assert.equal(seenDemands.length, 1);
    assert.equal(seenDemands[0], oneDemand);
    assert.equal(filtered.stated.length, count);
    assert.deepEqual(filtered.stated[0], full.stated[0]);
    assert.ok(filtered.stated[0]!.place !== null);
    assert.equal(evaluateStagedCurve(filtered.stated[0]!.place, 1)[0], 1);
    const laidCount = filtered.stated.filter((piece) => piece.place !== null).length;
    assert.equal(laidCount, 1, `expected only 1 laid root among ${count}, got ${laidCount}`);

    // Positive control: demanding two bodies lays exactly those two with full parity.
    const twoDemand = demandFor([0, count - 1]);
    const pair = layStated({
      ...timed,
      passes: countingPasses,
      demand: twoDemand,
    });
    assert.equal(seenDemands[1], twoDemand);
    assert.equal(pair.stated.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(pair.stated[0], full.stated[0]);
    assert.deepEqual(pair.stated[count - 1], full.stated[count - 1]);
  });

  test.each([8, 16])("public AutoMovieKinematicsBaseLaying.lay and revise filter and reuse demanded work across %i bodies", (count): void => {
    const rig = drawRig([-1]);
    const build = (unreadX: number) =>
      stageBases(
        Array.from({ length: count }, (_, i) => ({ ...rig, id: `body-${i}` })),
        Array.from({ length: count }, () => []),
        Array.from({ length: count }, (_, i) => ({
          body: i,
          from: 0,
          to: 1,
          keys: [],
          pace: { type: "keyed" as const },
          root: [
            [0, PLACE_0],
            [1, { position: { x: i === 1 ? unreadX : i + 1, y: 0, z: 0 }, rotation: STILL_ROT }],
          ],
        })),
        1,
      );

    const declared = build(2);
    const full = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [] }));
    const oneDemand = demandFor([0]);

    const cold = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: oneDemand }, undefined),
    );
    assert.equal(cold.pieces.filter((piece) => piece.place !== null).length, 1);
    assert.equal(cold.curves.length, 2);
    assert.deepEqual(cold.pieces[0], full[0]);

    // Warm repeat reuses the exact curve instances stored in edition.curves.
    const warm = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: oneDemand }, cold),
    );
    assert.equal(warm.pieces[0]!.place, cold.pieces[0]!.place);
    assert.deepEqual(warm.pieces[0]!.attitude, cold.pieces[0]!.attitude);
    assert.equal(warm.curves.length, 2);
    assert.equal(warm.curves[0]!.curve, cold.curves[0]!.curve);
    assert.equal(warm.curves[1]!.curve, cold.curves[1]!.curve);

    // Local edit of an unread body and undo leave the demanded curves untouched and unread body unlaid.
    const edited = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...build(9), carried: [], demand: oneDemand }, warm),
    );
    assert.equal(edited.pieces[0]!.place, cold.pieces[0]!.place);
    assert.equal(edited.pieces[1]!.place, null);
    assert.equal(edited.curves.length, 2);

    const undone = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: oneDemand }, edited),
    );
    assert.equal(undone.pieces[0]!.place, cold.pieces[0]!.place);
    assert.deepEqual(undone.pieces, cold.pieces);

    // Positive control & reorder: demanding two bodies in either order lays both with exact parity.
    const pairA = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: demandFor([0, count - 1]) }, undefined),
    );
    const pairB = acceptStaged(
      AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [], demand: demandFor([count - 1, 0]) }),
    );
    assert.equal(pairA.pieces.filter((piece) => piece.place !== null).length, 2);
    assert.equal(pairA.curves.length, 4);
    assert.deepEqual(pairA.pieces, pairB);
    assert.deepEqual(pairA.pieces[0], full[0]);
    assert.deepEqual(pairA.pieces[count - 1], full[count - 1]);
  });

  test("public AutoMovieKinematicsBaseLaying.lay transitively lays upstream frame owners and skips unrelated siblings", (): void => {
    const rig = drawRig([-1]);
    const place1 = { position: { x: 1, y: 0, z: 0 }, rotation: STILL_ROT };
    const bases: readonly stageBases.IPlainBase[] = [
      {
        body: 0,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" },
        root: [[0, PLACE_0], [1, place1]],
        in: { type: "fixed", body: 1, link: 0, site: -1, transform: PLACE_0 },
      },
      ...Array.from({ length: 5 }, (_, k): stageBases.IPlainBase => ({
        body: k + 1,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" },
        root: [[0, PLACE_0], [1, { position: { x: 2, y: 0, z: 0 }, rotation: STILL_ROT }]],
      })),
    ];
    const declared = stageBases(
      Array.from({ length: 6 }, (_, i) => ({ ...rig, id: `b-${i}` })),
      Array.from({ length: 6 }, () => []),
      bases,
      1,
    );
    const full = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [] }));
    const filtered = acceptStaged(
      AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [], demand: demandFor([0]) }),
    );
    assert.equal(filtered.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(filtered[0], full[0]);
    assert.deepEqual(filtered[1], full[1]);
    assert.equal(evaluateStagedCurve(filtered[0]!.place!, 1)[0], 3);
    for (let b = 2; b < 6; ++b) assert.equal(filtered[b]!.place, null);
  });

  test("playSteps skips independent undemanded body steps under 1-body demand while matching demanded parity", (): void => {
    const buildJointStaging = (count: number): IAutoMovieStaging => {
      const rig = drawRig([-1, 0]);
      return {
        ...TRIAL_SETTING,
        id: `demand-steps-${count}`,
        end: atMoment("end"),
        bodies: Array.from({ length: count }, (_, i) =>
          placeBody(`body-${i}`, { ...rig, id: `body-${i}` }, { place: PLACE_0 }, false)),
        statements: [
          momentAt("begin", 0),
          momentAt("end", 1),
          ...Array.from({ length: count }, (_, i) => ({
            type: "base" as const,
            id: `swing-${i}`,
            body: `body-${i}`,
            during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "keyed" as const },
            keys: [
              { at: atMoment("begin"), values: [{ of: "j1", value: 0 }] },
              { at: atMoment("end"), values: [{ of: "j1", value: 0.2 * (i + 1) }] },
            ],
          })),
        ],
      };
    };
    const runSteps = (count: number, demandBodies: readonly number[] | null) => {
      const timed = timeStaging(buildJointStaging(count));
      let checks = 0;
      const countingPasses: IPasses = {
        ...timed.passes,
        checkBase: (unit, props) => {
          ++checks;
          return timed.passes.checkBase(unit, props);
        },
      };
      const demand = demandBodies === null
        ? undefined
        : AutoMovieKinematicsMotionDemand.trace({
            staging: timed.staging,
            reads: timed.reads,
            outputs: demandBodies.map((body) => ({
              body,
              links: null,
              channels: null,
              from: timed.staging.bodies[body]!.from,
              to: timed.staging.bodies[body]!.to,
            })),
          }).value ?? undefined;
      const result = playSteps(
        {
          ...timed,
          passes: countingPasses,
          ...(demand === undefined ? {} : { demand }),
        },
        { durations: [], limits: new Map(), wanted: [], counts: new Map() },
        null,
      );
      assert.equal(result.type, "played");
      return { checks, result };
    };

    const full4 = runSteps(4, null);
    const one4 = runSteps(4, [0]);
    const one8 = runSteps(8, [0]);
    assert.equal(one4.checks, one8.checks, `1-body demand checkBase count must stay constant as undemanded bodies double: ${one4.checks} vs ${one8.checks}`);
    assert.ok(one4.checks < full4.checks, `1-body demand must run fewer checkBase calls than full playback: ${one4.checks} vs ${full4.checks}`);
    assert.deepEqual(one4.result.movement.pieces[0], full4.result.movement.pieces[0]);
    assert.ok(one4.result.movement.pieces[0]!.coordinates[0] !== null);
    assert.ok(Math.abs(evaluateStagedCurve(one4.result.movement.pieces[0]!.coordinates[0]!, 1)[0]! - 0.2) < 1e-6);

    // Positive control: demanding 2 independent bodies runs more step checks than 1 body.
    const two8 = runSteps(8, [0, 7]);
    assert.ok(two8.checks > one8.checks, `positive control: 2-body demand must check both bodies: ${two8.checks} vs ${one8.checks}`);
    assert.deepEqual(two8.result.movement.pieces[7], runSteps(8, null).result.movement.pieces[7]);
  });

  test("carryRoots and layBase skip inactive world bases with root keys without failing or losing demanded root parity", (): void => {
    const runWorldRoots = (count: number, demandBodies: readonly number[] | null) => {
      const timed = timeStaging(buildIndependentRootStaging(count));
      let checks = 0;
      const countingPasses: IPasses = {
        ...timed.passes,
        checkBase: (unit, props) => {
          ++checks;
          return timed.passes.checkBase(unit, props);
        },
      };
      const demand = demandBodies === null
        ? undefined
        : AutoMovieKinematicsMotionDemand.trace({
            staging: timed.staging,
            reads: timed.reads,
            outputs: demandBodies.map((body) => ({
              body,
              links: null,
              channels: null,
              from: timed.staging.bodies[body]!.from,
              to: timed.staging.bodies[body]!.to,
            })),
          }).value ?? undefined;
      const withDemand = {
        ...timed,
        passes: countingPasses,
        ...(demand === undefined ? {} : { demand }),
      };
      const base = acceptStaged(layBase(withDemand));
      const played = playSteps(
        withDemand,
        { durations: [], limits: new Map(), wanted: [], counts: new Map() },
        null,
      );
      assert.equal(played.type, "played");
      const written = acceptStaged(
        AutoMovieKinematicsMotionWriting.write({
          staging: timed.staging,
          schedule: timed.schedule,
          pieces: played.movement.pieces,
          loose: timed.staging.bodies.map((_, body) => ({ body, parts: [] })),
          events: [],
        }),
      );
      return { checks, base, played, written, timed, withDemand };
    };

    const full4 = runWorldRoots(4, null);
    const one4 = runWorldRoots(4, [0]);
    const one8 = runWorldRoots(8, [0]);
    assert.equal(one4.checks, one8.checks, `world-root 1-body checkBase must stay constant: ${one4.checks} vs ${one8.checks}`);
    assert.ok(one4.checks < full4.checks, `world-root 1-body must skip inactive steps: ${one4.checks} vs ${full4.checks}`);
    assert.deepEqual(one4.base.pieces[0], full4.base.pieces[0]);
    assert.deepEqual(one4.played.movement.pieces[0], full4.played.movement.pieces[0]);
    assert.equal(evaluateStagedCurve(one4.played.movement.pieces[0]!.place!, 1)[0], 1);

    // Inactive bodies' lazy coordinate/still getters are never triggered by carryRoots.
    let inactiveGetterReads = 0;
    const trackedLaid: readonly IAutoMovieResolvedPieces[] = one8.base.stated.map((piece, body) =>
      body === 0
        ? piece
        : {
            body: piece.body,
            interval: piece.interval,
            holder: piece.holder,
            place: null,
            attitude: null,
            get coordinates() {
              ++inactiveGetterReads;
              return piece.coordinates;
            },
            get still() {
              ++inactiveGetterReads;
              return piece.still;
            },
          },
    );
    const carried = acceptStaged(carryRoots(one8.withDemand, trackedLaid, []));
    assert.equal(inactiveGetterReads, 0, "carryRoots must not read lazy getters of inactive bodies");
    assert.deepEqual(carried.pieces[0], full4.base.pieces[0]);

    // Positive control 1: demanding two world-root bodies lays and writes both with full parity.
    const full8 = runWorldRoots(8, null);
    const two8 = runWorldRoots(8, [0, 7]);
    assert.ok(two8.checks > one8.checks);
    assert.deepEqual(two8.played.movement.pieces[0], full8.played.movement.pieces[0]);
    assert.deepEqual(two8.played.movement.pieces[7], full8.played.movement.pieces[7]);

    // Positive control 2: a genuinely missing root on a DEMANDED body still fails carryRoots with its diagnostic.
    const brokenDemanded = carryRoots(
      one4.withDemand,
      one4.base.stated.map((piece, body) => (body === 0 ? { ...piece, place: null, attitude: null } : piece)),
      [],
    );
    assert.equal(brokenDemanded.success, false);
    assert.ok(brokenDemanded.errors.some(({ reason }) => reason.includes("gives no place of its root")));
  });

  test("links empty vs omitted and separate rated coordinates on one body filter root and rate work cleanly", (): void => {
    const rig = drawRig([-1, 0, 0]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "one-body-two-rates",
      end: atMoment("end"),
      bodies: [placeBody("arm", rig, { place: PLACE_0 }, false)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "base",
          id: "move-root",
          body: "arm",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "keyed" },
          keys: [],
          root: {
            in: { type: "world" },
            keys: [
              { at: atMoment("begin"), place: PLACE_0 },
              { at: atMoment("end"), place: { position: { x: 2, y: 0, z: 0 }, rotation: STILL_ROT } },
            ],
          },
        },
      ],
    };
    const baseTimed = timeStaging(staging);
    const timed = {
      ...baseTimed,
      rates: [
        {
          statement: 2,
          body: 0,
          coordinate: 0,
          interval: { start: 0, end: 1 },
          rate: standCurve("scalar", [10], { start: 0, end: 1 }),
          ramp: 0,
        },
        {
          statement: 2,
          body: 0,
          coordinate: 1,
          interval: { start: 0, end: 1 },
          rate: standCurve("scalar", [20], { start: 0, end: 1 }),
          ramp: 0,
        },
      ],
    };
    const full = acceptStaged(layBase(timed));
    assert.ok(full.stated[0]!.coordinates[0] !== null && full.stated[0]!.coordinates[1] !== null);
    assert.equal(evaluateStagedCurve(full.pieces[0]!.place!, 1)[0], 2);

    // links: [] (empty) demands neither root nor limb joints -> skips world root base and both rates without carryRoots refusal.
    const emptyLinks = AutoMovieKinematicsMotionDemand.trace({
      staging: timed.staging,
      reads: timed.reads,
      outputs: [{ body: 0, links: new Int32Array(0), channels: new Int32Array(0), from: 0, to: 1 }],
    }).value!;
    const emptyResult = acceptStaged(layBase({ ...timed, demand: emptyLinks }));
    assert.equal(emptyResult.stated[0]!.place, null);
    assert.equal(emptyResult.stated[0]!.coordinates[0], null);
    assert.equal(emptyResult.stated[0]!.coordinates[1], null);

    // Coordinate-only demand for coordinate 0 (root: false) lays only coordinate 0's rate and skips root + coordinate 1.
    const coord0Only: AutoMovieKinematicsMotionDemand.IDemand = {
      unknowns: [{ unknown: { body: 0, root: false, coordinates: Int32Array.of(0) }, from: 0, to: 1 }],
      statements: new Int32Array(0),
      unread: new Int32Array(0),
    };
    const only0 = acceptStaged(layBase({ ...timed, demand: coord0Only }));
    assert.equal(only0.stated[0]!.place, null);
    assert.deepEqual(only0.stated[0]!.coordinates[0], full.stated[0]!.coordinates[0]);
    assert.equal(only0.stated[0]!.coordinates[1], null);
    const writtenOnly0 = acceptStaged(
      AutoMovieKinematicsMotionWriting.write({
        staging: timed.staging,
        schedule: timed.schedule,
        pieces: only0.pieces,
        loose: [{ body: 0, parts: [] }],
        events: [],
      }),
    );
    assert.ok(writtenOnly0.bodies[0]!.coordinates[0]! >= 0);
    assert.equal(writtenOnly0.bodies[0]!.coordinates[1], -1);

    // links: null (omitted) demands whole body -> exact parity with full layBase.
    const omittedLinks = AutoMovieKinematicsMotionDemand.trace({
      staging: timed.staging,
      reads: timed.reads,
      outputs: [{ body: 0, links: null, channels: null, from: 0, to: 1 }],
    }).value!;
    const whole = acceptStaged(layBase({ ...timed, demand: omittedLinks }));
    assert.deepEqual(whole.pieces[0], full.pieces[0]);
  });

  test("playSteps body selection reconciles channel-only, unresolved spelling, root-link, and empty-unknown demands (30277cd108b)", (): void => {
    const actorRig: IAutoMovieRig = {
      type: "rig",
      id: "reconcile-arm",
      links: [
        { id: "post", solids: [], mass: null },
        { id: "arm", solids: [], mass: null },
      ],
      joints: [
        {
          id: "hinge",
          parent: "post",
          child: "arm",
          frame: PLACE_0,
          motion: {
            type: "axes",
            axes: [
              {
                id: "lift",
                motion: "turn",
                direction: { x: 0, y: 0, z: 1 },
                range: { least: -90, most: 90 },
                rest: 0,
              },
            ],
          },
        },
      ],
      sites: [
        {
          id: "tip",
          on: { type: "link", id: "arm", frame: { position: { x: 0.5, y: 0, z: 0 }, rotation: STILL_ROT } },
          surface: { type: "point" },
        },
      ],
    };
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "reconcile-demand-steps",
      end: atMoment("end"),
      bodies: [
        placeBody("actor-0", actorRig, { place: PLACE_0 }, true),
        placeBody("actor-1", actorRig, { place: { position: { x: 2.5, y: 0, z: 0 }, rotation: STILL_ROT } }, true),
      ],
      statements: [
        momentAt("start", 0),
        momentAt("reach", 1),
        momentAt("end", 2),
        { ...goalOnPlace("lift-0", atMoment("reach"), onBody("actor-0", "tip"), { x: 0.25 * Math.sqrt(3), y: 0.25, z: 0 }), required: true },
        goalOnPlace("lift-1", atMoment("reach"), onBody("actor-1", "tip"), { x: 2.5 + 0.25 * Math.sqrt(3), y: 0.25, z: 0 }),
      ],
    };
    const runWith = (
      demand: AutoMovieKinematicsMotionDemand.IDemand | null,
    ) => {
      const timed = timeStaging(staging);
      let solves = 0;
      const countingPasses: IPasses = {
        ...timed.passes,
        solvePose: (unit, request) => {
          ++solves;
          return timed.passes.solvePose(unit, request);
        },
      };
      const played = playSteps(
        {
          ...timed,
          passes: countingPasses,
          ...(demand === null ? {} : { demand }),
        },
        { durations: [], limits: new Map(), wanted: [], counts: new Map() },
        null,
      );
      assert.equal(played.type, "played");
      const angleOf = (body: number): number => {
        const piece = played.movement.pieces[body]!;
        const curve = piece.coordinates[0];
        return curve === null || curve === undefined ? piece.still[0]! : evaluateStagedCurve(curve, 1)[0]!;
      };
      return { solves, angle0: angleOf(0), angle1: angleOf(1), demand };
    };
    const baseTimed = timeStaging(staging);
    const lift1Index = baseTimed.staging.statements.findIndex(({ statement }) => statement.id === "lift-1");
    assert.ok(lift1Index >= 0);
    const trace = (outputs: Parameters<typeof resolveDemand>[0]) =>
      resolveDemand(outputs).trace(baseTimed.staging, baseTimed.reads);

    // 1. Valid channel-only demand ("hinge.lift", links: []) selects actor-1 coordinate and solves lift-1.
    const valid = runWith(trace({
      outputs: [
        { body: "actor-0", links: ["post"] },
        { body: "actor-1", links: [], channels: ["hinge.lift"] },
      ],
    }));
    assert.ok(Math.abs(valid.angle0) > 1e-3);
    assert.ok(Math.abs(valid.angle1) > 1e-3);

    // 2. Unresolved channel spelling ("hinge:lift", links: []) selects zero unknowns on actor-1:
    // playSteps skips actor-1's step completely, leaving hinge.lift at 0 while solving required actor-0.
    const unresolvedDemand = trace({
      outputs: [
        { body: "actor-0", links: ["post"] },
        { body: "actor-1", links: [], channels: ["hinge:lift"] },
      ],
    });
    const unresolved = runWith(unresolvedDemand);
    assert.ok(Math.abs(unresolved.angle0) > 1e-3);
    assert.ok(Math.abs(unresolved.angle1) < 1e-9);
    assert.ok(unresolved.solves < valid.solves, "unresolved channel must skip actor-1 pose solves");
    assert.ok(unresolvedDemand !== null && unresolvedDemand.unread.includes(lift1Index));

    // 3. Root-link demand (links: ["post"], channels: []) demands actor-1's root unknown via wayToLink,
    // pulling world-frame goal lift-1 and solving hinge.lift (reconciled with Compiler 30277cd108b).
    const postOnly = runWith(trace({
      outputs: [
        { body: "actor-0", links: ["post"] },
        { body: "actor-1", links: ["post"], channels: [] },
      ],
    }));
    assert.ok(Math.abs(postOnly.angle1) > 1e-3);

    // 4. Explicit empty-unknown entry for actor-1 must NOT activate actor-1's step in playSteps.
    const emptyUnknownDemand: AutoMovieKinematicsMotionDemand.IDemand = {
      ...unresolvedDemand!,
      unknowns: [
        ...unresolvedDemand!.unknowns,
        { unknown: { body: 1, root: false, coordinates: new Int32Array(0) }, from: 0, to: 2 },
      ],
    };
    const emptyUnknown = runWith(emptyUnknownDemand);
    assert.equal(emptyUnknown.solves, unresolved.solves);
    assert.ok(Math.abs(emptyUnknown.angle1) < 1e-9);
  });
});
