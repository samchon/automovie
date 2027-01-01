import type {
  IAutoMovieModelProducts,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { dressingRig } from "../rig-making/dressingRig";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { changedBodies } from "../staging-playing/changedBodies";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { drawRig } from "../test/drawRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { fittedSupports } from "./fittedSupports";
import { groupLoose } from "./groupLoose";
import { moverOfLoose } from "./moverOfLoose";
import { simulateLoose } from "./simulateLoose";

describe("Fitted sheet support", () => {
  const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const edges = flat.map((point, i) => ({ id: String(i), points: [point, flat[(i + 1) % 3]!], allowance: 0 }));
  const fabric = {
    id: "cloth", density: 0.3, thickness: 0.001, friction: 0.4,
    warp: 100, weft: 100, shear: 40, bending: 0.001, damping: 0.01,
  };
  const layer: IAutoMovieModelProducts.ILayer = {
    id: "outer", origin: TRIAL_ORIGIN.position, stance: [],
    support: { fabric, clearance: 0.001, stretch: 0.01 },
    cut: {
      name: "outer", pattern: { panels: [{ id: "panel", grain: { x: 0, y: 1 }, edges }] },
      outlines: [], solution: {}, seams: [], closures: [], overlays: [], folds: [],
      density: fabric.density, fabric, holds: [], sites: [], placements: {},
      topology: {
        flat: [...flat, flat[0]!], panels: Array(4).fill("panel"), particles: [0, 1, 2, 0], indices: [0, 1, 2],
        masses: [0.05, 0.05, 0.05], seams: [], rims: [],
      },
    },
    surface: {
      domain: "outer", step: 0, bounds: null, mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
      },
    },
  };
  const sheet = acceptStaged(dressingRig("wear", [layer]));
  const rig = createBlockRig({ id: "base", half: { x: 0.01, y: 0.01, z: 0.01 }, mass: 1, sites: [] });
  const reference = { type: "reference", target: "dressing", id: "wear", scope: [] } as const;
  const fitting = {
    part: layer.id, layer: layer.id, carrier: "carrier", during: spanOf(atMoment("on"), atMoment("off")), closes: 0.25,
  };
  const declare = (
    passes: IPasses, fittings: readonly IAutoMovieStagingBody.IFitting[] = [fitting], wearer = rig, extra = false,
  ) =>
    readDeclaration({
      passes, rig: () => ({ success: true, value: sheet }),
      staging: {
        ...TRIAL_SETTING, id: "support", end: atMoment("end"), gravity: TRIAL_ORIGIN.position,
        statements: [momentAt("on", 0.25), momentAt("off", 0.75), momentAt("end", 1)],
        bodies: [
          { ...placeBody("cloth", sheet, {}, true), rig: reference, fittings },
          placeBody("carrier", wearer, {}, true),
          ...(extra ? [placeBody("weight", rig, { place: { ...TRIAL_ORIGIN, position: { x: 10, y: 0, z: 0 } } })] : []),
        ],
      },
    });
  const plan = (passes: IPasses, fittings?: readonly IAutoMovieStagingBody.IFitting[], wearer = rig, extra = false) => {
    const timed = acceptStaged(setTimes({
      passes, ...acceptStaged(declare(passes, fittings, wearer, extra)), ways: [], state: { durations: [], limits: new Map(), wanted: [] },
    }));
    const place = (body: number, x: number, start: number, end: number): IAutoMovieResolvedPieces => ({
      body, interval: { start, end }, holder: -1, place: standCurve("place", [x, 0, 0], { start, end }),
      attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }), coordinates: [], still: new Float64Array(),
    });
    const pieces = [place(0, 0, 0, 1), place(1, 2, 0, 0.5), place(1, 5, 0.5, 1)];
    if (extra) pieces.push(place(2, 10, 0, 1));
    const request = acceptStaged(groupLoose(timed, { pieces })).find((one) =>
      one.members.some(({ part }) => part.body === 0 && part.loose === 0));
    assert.ok(request && request.leaders.includes(1));
    assert.deepEqual(moverOfLoose(timed, request.members[0]!.part), { by: "simulation", from: 0.25 });
    return { timed, request, pieces };
  };

  test.each(["read", "report", "average", "partial", "world", "cache"] as const)(
    "support reservations survive adoption and unwind on %s",
    (phase) => {
      let live = 0;
      let peak = 0;
      let reads = 0;
      let drops = 0;
      let allocations = 0;
      const fault = new Error(phase);
      const reserve = (bytes: number) => {
        if (bytes === 72 && ++allocations === (phase === "average" ? 1 : phase === "world" ? 2 : -1))
          throw fault;
        live += bytes;
        peak = Math.max(peak, live);
        let held = true;
        return () => {
          assert.ok(held);
          held = false;
          live -= bytes;
        };
      };
      const warning = stagingFinding({
        kind: "missing", severity: "warning", segments: ["layer"], value: layer.id,
        expected: "A panel", reason: "Incomplete panel.", fix: "Complete the panel.",
      });
      const { timed, request, pieces } = plan({
        ...bindPasses(), reserve,
        fitLayer: () => ({ success: true, value: {
          layer, rig: { rig, root: TRIAL_ORIGIN },
          read() {
            ++reads;
            if (phase === "read") throw fault;
            const vertices = Float32Array.from(layer.surface.mesh.positions);
            const value = phase === "partial" && reads === 1
              ? new Proxy(vertices, {
                  get(target, key) {
                    if (key === "4") throw fault;
                    return Reflect.get(target, key, target);
                  },
                })
              : vertices;
            return { success: true, value, warnings: [warning] };
          },
          release() {
            ++drops;
            // Four row indices and three counts survive every read. On success
            // the nine doubles of the adopted seam must already coexist with them.
            assert.equal(live, phase === "cache" || phase === "world" || reads > 1 ? 100 : 28);
          },
        } }),
      });
      const releases: (() => void)[] = [];
      try {
        const [support] = fittedSupports(timed, pieces, request.members, { start: 0, end: 1 }, () => {
          if (phase === "report") throw fault;
        }, releases);
        assert.ok(support);
        assert.equal(live, 28);
        if (phase === "cache") {
          const first = support.read(0.5, "before");
          const next = support.read(0.5, "after");
          assert.equal(first?.[0], 2);
          assert.equal(next?.[0], 5);
          assert.equal(peak, 172);
          assert.equal(live, 100);
        } else assert.throws(() => support.read(0.5, "before"), (error) => error === fault);
        assert.deepEqual([reads, drops], [1, 1]);
        if (phase === "average" || phase === "partial" || phase === "world") {
          assert.equal(live, phase === "world" ? 100 : 28);
          assert.equal(support.read(0.5, "before")?.[0], 2);
          assert.equal(support.read(0.5, "after")?.[0], 5);
          assert.deepEqual([reads, drops], phase === "world" ? [1, 1] : [2, 2]);
          assert.deepEqual([live, peak], [100, 172]);
        }
      } finally {
        for (const release of releases) release();
      }
      assert.equal(live, 0);
    },
  );

  test("a later fit refusing its index unwinds the first before any simulation", () => {
    const failure = new Error("second support");
    let live = 0;
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      reserve(bytes) {
        assert.equal(bytes, 28);
        if (live) throw failure;
        live += bytes;
        return () => { live -= bytes; };
      },
      fitLayer: () => ({ success: true, value: {
        layer, rig: { rig, root: TRIAL_ORIGIN }, read: () => assert.fail("partial setup"),
      } }),
    }, [fitting, { ...fitting, during: spanOf(atMoment("off"), atMoment("end")) }]);
    assert.throws(() => simulateLoose(timed, { pieces }, request, 1, null), (error) => error === failure);
    assert.equal(live, 0);
  });

  test("keeps support time, scope, seam means and both sides of a moving carrier", () => {
    let fits = 0;
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      fitLayer(source, name) {
        assert.deepEqual(source, reference);
        assert.equal(name, "outer");
        return { success: true, value: {
          layer, rig: { rig, root: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } },
          read: () => {
            ++fits;
            return { success: true, value: Float32Array.of(0, 0, 0, 2, 0, 0, 1, 1, 0, 2, 0, 0) };
          },
        } };
      },
    });
    const read = (start: number, end: number) =>
      fittedSupports(timed, pieces, request.members, { start, end }, ({ reason }) => assert.fail(reason));
    assert.deepEqual(read(0, 0.25), []);
    assert.deepEqual(read(0.75, 1), []);
    const [fit] = read(0.375, 0.625);
    assert.ok(fit);
    assert.deepEqual([fit.during, fit.closes, fit.part, fit.body], [{ start: 0.25, end: 0.75 }, 0.25, 0, 0]);
    assert.deepEqual(fit.read(0.5, "before"), Float64Array.of(2, 0, 0, 3, 0, 0, 2, 1, 0));
    assert.deepEqual(fit.read(0.5, "after"), Float64Array.of(5, 0, 0, 6, 0, 0, 5, 1, 0));
    assert.equal(fits, 1);
  });

  test("a carrier joint changes the sewn shape while the dressing keeps the same sheet", () => {
    const wearer = drawRig([-1, 0]);
    const bends: number[] = [];
    const adopted: number[] = [];
    let live = 0;
    let peak = 0;
    const vertices = Float32Array.from(layer.surface.mesh.positions);
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
      fitLayer: () => ({ success: true, value: {
        layer, rig: { rig: wearer, root: TRIAL_ORIGIN },
        release: () => adopted.push(live),
        read(posed) {
          const bend = posed.values[0]!;
          bends.push(bend);
          vertices[2] = bend / 128;
          vertices[11] = bend / 64;
          return { success: true, value: vertices };
        },
      } }),
    }, [fitting], wearer);
    const posed = pieces.map((piece) => piece.body === 0 ? piece : {
      ...piece, place: standCurve("place", [2, 0, 0], piece.interval),
      still: Float64Array.of(0),
      coordinates: [standCurve("scalar", [piece.interval.start ? 32 : 0], piece.interval)],
    });
    const releases: (() => void)[] = [];
    const [fit] = fittedSupports(timed, posed, request.members, { start: 0, end: 1 }, ({ reason }) => assert.fail(reason), releases);
    assert.ok(fit);
    const flat = fit.read(0.375, "after");
    assert.deepEqual(fit.read(0.5, "before"), flat);
    const bent = fit.read(0.5, "after");
    assert.deepEqual(bends, [0, 32]);
    assert.deepEqual(flat, Float64Array.of(2, 0, 0, 3, 0, 0, 2, 1, 0));
    assert.deepEqual(bent, Float64Array.of(2, 0, 0.375, 3, 0, 0, 2, 1, 0));
    vertices.fill(0);
    assert.deepEqual(fit.read(0.625, "after"), bent);
    assert.equal(bends.length, 2);
    // Four rows, three counts, one cached angle, nine sewn coordinates.
    assert.deepEqual(adopted, [108, 108]);
    assert.equal(live, 108);
    // An unchanged pose coexists with its cached angle and nine world coordinates.
    assert.equal(peak, 108 + 8 + 72);
    for (const release of releases) release();
    assert.equal(live, 0);
  });

  test("keeps the first overlapping fit across a cut and admits the next adjacent fit", () => {
    let preparations = 0;
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      fitLayer: () => {
        ++preparations;
        return { success: true, value: {
          layer, rig: { rig, root: TRIAL_ORIGIN },
          read: () => ({ success: true, value: Float32Array.from(layer.surface.mesh.positions) }),
        } };
      },
    }, [
      fitting,
      { ...fitting, during: spanOf(atMoment("on"), atMoment("end")) },
      { ...fitting, during: spanOf(atMoment("off"), atMoment("end")) },
    ]);
    const read = (start: number) => {
      const findings: IPasses.IFinding[] = [];
      const supports = fittedSupports(timed, pieces, request.members, { start, end: 1 }, (one) => findings.push(one));
      assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [["conflict", ["bodies", 0, "fittings", 1]]]);
      return supports.map(({ during }) => [during.start, during.end]);
    };
    assert.deepEqual(read(0.25), [[0.25, 0.75], [0.75, 1]]);
    assert.deepEqual(read(0.75), [[0.75, 1]]);
    assert.equal(preparations, 3);
  });

  test("preserves distinct causes and rejects an unknown seam particle", () => {
    const finding = stagingFinding({
      kind: "missing", severity: "warning", segments: ["layer"], value: layer.id,
      expected: "A fitted panel", reason: "The panel is incomplete.", fix: "Complete the panel.",
    });
    const left = { ...finding, causes: [{ ...finding, value: -0 }] };
    const right = { ...finding, causes: [{ ...finding, value: 0 }] };
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      fitLayer: () => ({ success: true, warnings: [left, right, left], value: {
        layer: { ...layer, cut: { ...layer.cut, topology: { ...layer.cut.topology!, particles: [0, 1, 2, 3] } } },
        rig: { rig, root: TRIAL_ORIGIN },
        read: () => assert.fail("The map is invalid before posing."),
      } }),
    });
    const findings: IPasses.IFinding[] = [];
    const supports = fittedSupports(timed, pieces, request.members, { start: 0, end: 1 }, (one) => findings.push(one));
    assert.deepEqual(supports, []);
    assert.deepEqual(findings.map(({ severity }) => severity), ["warning", "warning", "error"]);
    assert.deepEqual(findings.slice(0, 2).map(({ causes }) => causes), [[left], [right]]);
    assert.deepEqual(findings[2]!.segments, ["bodies", 0, "fittings", 0]);
  });

  test("leaves the sheet and its other supports when a named carrier is missing", () => {
    const answer = declare(bindPasses(), [{ ...fitting, carrier: "absent" }, fitting]);
    assert.equal(answer.success, false);
    assert.deepEqual(answer.errors[0]!.segments, ["bodies", 0, "fittings", 0, "carrier"]);
    assert.equal(answer.value?.staging.bodies[0]!.fittings?.length, 1);
  });

  test("reopens a carried sheet on a changed carrier or closing clock and on undo", () => {
    const { timed } = plan(bindPasses());
    const before = { ...timed, steps: [] };
    const bodies = timed.staging.bodies.map((body) => body.fittings ? {
      ...body, fittings: body.fittings.map((fit) => ({ ...fit, closes: 0.125 })),
    } : body);
    const after = { ...before, staging: { ...before.staging, bodies } };
    const changed = (a: typeof before, b: typeof before, second: number, begun: string[] = []) =>
      [...changedBodies({ before: a, after: b, second, begun, tracked: [] })].sort();
    assert.deepEqual(changed(before, before, 0.375), []);
    assert.deepEqual(changed(before, after, 0.375), ["cloth"]);
    assert.deepEqual(changed(after, before, 0.375), ["cloth"]);
    assert.deepEqual(changed(before, before, 0.375, ["carrier"]), ["carrier", "cloth"]);
    assert.deepEqual(changed(before, before, 0.75, ["carrier"]), ["carrier"]);
  });

  test("reports a conflict when a jumping carrier intersects the fitted sheet", () => {
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      fitLayer: () => ({ success: true, value: {
        layer, rig: { rig, root: TRIAL_ORIGIN },
        read: () => ({ success: true, value: Float32Array.from(layer.surface.mesh.positions) }),
      } }),
    });
    const first = acceptStaged(simulateLoose(timed, { pieces }, request, 0.25, null));
    const held = simulateLoose(timed, { pieces }, request, 0.75, first);
    assert.equal(held.success, false);
    assert.ok(held.errors.some(({ kind }) => kind === "conflict"));
    assert.deepEqual(held.value.end.map(({ part }) => part), [request.members[0]!.part]);
  });

  test("passes the same sheet to Physics before, during and after the fit", () => {
    const base = bindPasses();
    const intervals: number[][] = [];
    const expiries: (number | undefined)[] = [];
    const liveAtEntry: number[] = [];
    let live = 0;
    let draws = 0;
    let releases = 0;
    let lagged = 0;
    const passes: IPasses = {
      ...base,
      reserve(bytes) {
        live += bytes;
        return () => { live -= bytes; };
      },
      followLoose(unit, props) {
        if (live === 28) ++lagged;
        return base.followLoose(unit, props);
      },
      fitLayer: () => ({ success: true, value: {
        layer, rig: { rig, root: TRIAL_ORIGIN },
        read() {
          ++draws;
          return { success: true, value: Float32Array.from(layer.surface.mesh.positions, (v, i) => i % 3 === 2 ? 0.125 : v) };
        },
        release() { ++releases; },
      } }),
      simulateLoose(unit, props) {
        liveAtEntry.push(live);
        intervals.push([props.interval.start, props.interval.end, props.supports?.length ?? 0]);
        expiries.push(props.releasedSupportAt);
        return base.simulateLoose(unit, props);
      },
    };
    const { timed, request, pieces: [cloth, carrier] } = plan(passes);
    const interval = { start: 0, end: 1 };
    const pieces = [cloth!, {
      ...carrier!, interval, place: standCurve("place", [2, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    }];
    const run = (until: number, before: Parameters<typeof simulateLoose>[4]) =>
      acceptStaged(simulateLoose(timed, { pieces }, request, until, before));
    const first = run(0.25, null);
    const held = run(0.75, first);
    const released = run(1, held);
    assert.equal(first.releasedSupportAt, undefined);
    assert.equal(held.releasedSupportAt, 0.75);
    assert.equal(released.releasedSupportAt, undefined);
    assert.deepEqual(expiries, [undefined, 0.75]);
    assert.deepEqual(intervals, [[0.25, 0.75, 1], [0.75, 1, 0]]);
    assert.deepEqual([live, draws, releases], [0, 1, 1]);
    assert.deepEqual(liveAtEntry, [28, 0]);
    // Physics cuts at the end of a fit internally. An independent rigid member
    // leaving the run at that instant also causes a second Kinematics stage.
    const grouped = plan(passes, [fitting], rig, true);
    const weight = grouped.pieces.find(({ body }) => body === 2);
    assert.ok(weight);
    const on = grouped.timed.schedule.seconds.indexOf(0.25);
    const off = grouped.timed.schedule.seconds.indexOf(0.75);
    assert.ok(on >= 0 && off >= 0);
    const sheetMembers = grouped.request.members.filter(({ part }) => part.body === 0);
    assert.deepEqual(sheetMembers, request.members);
    const together: typeof grouped.request = {
      ...grouped.request, forced: 0.25,
      members: [...sheetMembers, { part: { body: 2, link: null, loose: null }, from: on, to: off }],
    };
    const groupRun = (until: number, before: Parameters<typeof simulateLoose>[4]) =>
      acceptStaged(simulateLoose(grouped.timed, { pieces: [...pieces, weight] }, together, until, before));
    const whole = groupRun(1, null);
    assert.deepEqual(expiries.slice(2), [undefined, undefined]);
    assert.deepEqual(intervals.slice(2), [[0.25, 0.75, 1], [0.75, 1, 0]]);
    assert.deepEqual(liveAtEntry.slice(2), [28, 100]);
    assert.deepEqual([live, draws, releases], [0, 2, 2]);
    // The weight becomes a second led solid at release. The independent
    // sheet keeps its original clock and sees only the carrier.
    assert.equal(whole.end.length, 1);
    const { memory, ...state } = whole.end[0]!;
    const { memory: single, ...alone } = released.end[0]!;
    assert.deepEqual(state, alone);
    assert.deepEqual([...memory.slice(4, 6)], [0.75, 2]);
    assert.deepEqual([...single.slice(4, 6)], [0.75, 1]);
    assert.deepEqual(memory.slice(0, 4), single.slice(0, 4));
    assert.deepEqual(memory.slice(6), single.slice(6));
    const prior = lagged;
    simulateLoose(timed, { pieces }, { ...request, forced: 1 }, 0.75, null);
    assert.ok(lagged > prior);
    assert.deepEqual([live, draws, releases], [0, 2, 2]);
    const uninterrupted = run(1, null);
    assert.deepEqual(intervals.slice(4), [[0.25, 1, 1]]);
    assert.deepEqual(uninterrupted.end, released.end);
    assert.deepEqual([live, draws, releases], [0, 3, 3]);
    const weightHeld = groupRun(0.75, null);
    const weightReleased = groupRun(1, weightHeld);
    assert.deepEqual(expiries.slice(4), [undefined, undefined, undefined]);
    assert.deepEqual(weightReleased.end, whole.end);
    const sheetParts = (run: typeof whole) => run.loose.flatMap(({ body, parts }) => body === 0 ? parts : []);
    const split = [...sheetParts(weightHeld), ...sheetParts(weightReleased)];
    assert.ok(split.length >= 2);
    assert.deepEqual(sheetParts(whole), split);
    assert.deepEqual([live, draws, releases], [0, 4, 4]);
    // Identical incoming memory without evidence of an expiring fit
    // must retain its earlier clock. No support reader is active here.
    const { releasedSupportAt, ...withoutExpiry } = held;
    assert.equal(releasedSupportAt, 0.75);
    const ordinary = run(1, withoutExpiry);
    assert.equal(expiries.at(-1), undefined);
    assert.deepEqual([...ordinary.end[0]!.memory.slice(4, 6)], [0.5, 1]);
    assert.deepEqual([live, draws, releases], [0, 4, 4]);
    for (const one of [first, held, released]) assert.deepEqual(one.end.map(({ part }) => part), [request.members[0]!.part]);
    for (const one of [held, released]) {
      const expected = [2, 0, 0.125, 3, 0, 0.125, 2, 1, 0.125];
      const { places } = one.end[0]!;
      assert.equal(places.length, expected.length);
      for (const [i, value] of places.entries())
        assert.ok(Math.abs(value - expected[i]!) <= TRIAL_SETTING.tolerance.distance, String(value));
    }
  });
});
