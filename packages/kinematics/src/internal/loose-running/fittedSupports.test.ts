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
    passes: IPasses, fittings: readonly IAutoMovieStagingBody.IFitting[] = [fitting], wearer = rig,
  ) =>
    readDeclaration({
      passes, rig: () => ({ success: true, value: sheet }),
      staging: {
        ...TRIAL_SETTING, id: "support", end: atMoment("end"), gravity: TRIAL_ORIGIN.position,
        statements: [momentAt("on", 0.25), momentAt("off", 0.75), momentAt("end", 1)],
        bodies: [
          { ...placeBody("cloth", sheet, {}, true), rig: reference, fittings },
          placeBody("carrier", wearer, {}, true),
        ],
      },
    });
  const plan = (passes: IPasses, fittings?: readonly IAutoMovieStagingBody.IFitting[], wearer = rig) => {
    const timed = acceptStaged(setTimes({
      passes, ...acceptStaged(declare(passes, fittings, wearer)), ways: [], state: { durations: [], limits: new Map(), wanted: [] },
    }));
    const place = (body: number, x: number, start: number, end: number): IAutoMovieResolvedPieces => ({
      body, interval: { start, end }, holder: -1, place: standCurve("place", [x, 0, 0], { start, end }),
      attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }), coordinates: [], still: new Float64Array(),
    });
    const pieces = [place(0, 0, 0, 1), place(1, 2, 0, 0.5), place(1, 5, 0.5, 1)];
    const [request] = acceptStaged(groupLoose(timed, { pieces }));
    assert.ok(request && request.leaders.includes(1));
    assert.deepEqual(moverOfLoose(timed, request.members[0]!.part), { by: "simulation", from: 0.25 });
    return { timed, request, pieces };
  };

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
    const vertices = Float32Array.from(layer.surface.mesh.positions);
    const { timed, request, pieces } = plan({
      ...bindPasses(),
      fitLayer: () => ({ success: true, value: {
        layer, rig: { rig: wearer, root: TRIAL_ORIGIN },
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
    const [fit] = fittedSupports(timed, posed, request.members, { start: 0, end: 1 }, ({ reason }) => assert.fail(reason));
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
    const { timed, request, pieces: [cloth, carrier] } = plan({
      ...base,
      fitLayer: () => ({ success: true, value: {
        layer, rig: { rig, root: TRIAL_ORIGIN },
        read: () => ({ success: true, value: Float32Array.from(layer.surface.mesh.positions, (v, i) => i % 3 === 2 ? 0.125 : v) }),
      } }),
      simulateLoose(unit, props) {
        intervals.push([props.interval.start, props.interval.end, props.supports?.length ?? 0]);
        return base.simulateLoose(unit, props);
      },
    });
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
    assert.deepEqual(intervals, [[0.25, 0.75, 1], [0.75, 1, 0]]);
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
