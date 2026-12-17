import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";

import type { IHumanPerformancePropSnapshot } from "../material-contact/site/IHumanPerformancePropSnapshot";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanPropSite } from "./prepareHumanPropSite";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { assertDeepClose } from "../test/motions/assertDeepClose";

describe("prepareHumanPropSite", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("composes articulated affordances, point overrides, and fallbacks, and refuses unknown points without fallback", () => {
    const worldFrame = { position: { x: 1, y: 0, z: 2 }, rotation: identity };
    const bike: IAutoMovieMotionHumanProp = {
      subject: "bike",
      frame: worldFrame,
      points: {
        seat: { point: { x: 0, y: 0.9, z: -0.2 }, normal: { x: 0, y: 1, z: 0 } },
      },
      point: (id) => (t, travel) =>
        id === "pedal"
          ? {
              point: { x: 1.1, y: 0.25 + (travel.crank ?? 0) + 0.01 * t, z: 2.1 },
              normal: { x: 0, y: 1, z: 0 },
            }
          : undefined,
    };
    const self = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [bike],
      composition: { type: "parallel", parts: [] },
    });
    const state = self.props[0]!;
    state.travel = () => ({ crank: 0.05 });

    const readSeat: ReturnType<typeof prepareHumanPropSite> = prepareHumanPropSite(state, state.frame, "seat");
    assert.ok(vclose(requireMotionValue(readSeat(0)).position, { x: 1, y: 0.9, z: 1.8 }, 1e-12));

    const warning: IAutoMovieArchetypeError = {
      domain: "archetype", archetype: "bike", kind: "articulation", severity: "warning",
      axis: "crank", path: "bike.crank", value: 1, feasible: null,
      expected: "a turn inside the crank range", reason: "the crank reached its limit",
      fix: "reduce the crank travel",
    };
    const snapshot: IHumanPerformancePropSnapshot = {
      frame: worldFrame, posed: { affordances: [] }, external: false,
      traveled: true, travel: { crank: 1 }, diagnostics: [warning],
    };
    const advised: ReturnType<typeof readSeat> = readSeat(2, snapshot);
    assert.equal(advised.success, true);
    assert.equal(advised.warnings?.[0]?.source, warning);
    const error: IAutoMovieArchetypeError = { ...warning, severity: "error" };
    const partial: ReturnType<typeof readSeat> = readSeat(3, {
      ...snapshot, diagnostics: [warning, error],
    });
    assert.equal(partial.success, false);
    assertDeepClose(partial.value, advised.value, "the retained site is stationary", 0);
    assert.ok(partial.value !== null && vclose(partial.value.position, { x: 1, y: 0.9, z: 1.8 }, 1e-12));
    assert.equal(partial.warnings?.[0]?.source, warning);
    assert.equal(partial.errors[0]?.source, error);
    assert.equal(partial.errors[0]?.location?.filmTime, 3);

    const readPedal: ReturnType<typeof prepareHumanPropSite> = prepareHumanPropSite(state, state.frame, "pedal");
    assert.ok(vclose(requireMotionValue(readPedal(2)).position, { x: 1.1, y: 0.32, z: 2.1 }, 1e-12));
    const moving: ReturnType<typeof readPedal> = readPedal(2, {
      ...snapshot, diagnostics: [warning, error],
    });
    assert.ok(!moving.success && moving.value !== null);
    assert.equal(moving.errors[0]?.source, error);
    assert.equal(moving.warnings?.[0]?.source, warning);
    assert.ok(vclose(moving.value.position, { x: 1.1, y: 1.27, z: 2.1 }, 1e-12));

    const readWithFallback: ReturnType<typeof prepareHumanPropSite> = prepareHumanPropSite(
      state,
      state.frame,
      "missing",
      (): ReturnType<typeof readSeat> => ({ success: true, value: { position: { x: 9, y: 8, z: 7 }, rotation: identity } }),
    );
    assert.ok(vclose(requireMotionValue(readWithFallback(0)).position, { x: 9, y: 8, z: 7 }, 1e-12));

    const readMissing: ReturnType<typeof prepareHumanPropSite> = prepareHumanPropSite(state, state.frame, "missing");
    const absent: ReturnType<typeof readMissing> = readMissing(0);
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(absent);
    assert.equal(absent.value, null);
    assert.equal(finding.axis, "point");
    assert.equal(finding.location?.filmTime, 0);
  });

  // Work-count guard: a selected read projects one contact, an unsupported
  // shortcut evaluates the complete pose, and neither is cached across times.
  test("reads a moving pedal from the projection and a held grip from the complete pose", () => {
    const counts = { site: 0, articulate: 0 };
    function pedalAt(crank: number): IAutoMovieAffordance {
      const radians: number = (crank * Math.PI) / 180;
      return {
        id: "pedal", kind: "pedal", extent: null,
        frame: { translation: { x: 2 * Math.cos(radians), y: 1, z: -2 * Math.sin(radians) }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
      };
    }
    function gripAt(crank: number): IAutoMovieAffordance {
      return { ...pedalAt(crank), id: "grip", kind: "handle" };
    }
    const model: IAutoMovieMotionHumanObject.IModel = {
      affordances: [pedalAt(0), gripAt(0)],
      articulate: (state: Readonly<Record<string, number>>) => {
        ++counts.articulate;
        return { affordances: [pedalAt(state.crank ?? 0), gripAt(state.crank ?? 0)] };
      },
      prepareArticulateSite: () => (id: string, state: Readonly<Partial<Record<string, number>>>) => {
        ++counts.site;
        return id === "pedal" ? pedalAt(state.crank ?? 0) : undefined;
      },
    };
    const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "bike", model, { type: "floor", at: { x: 1, y: 0, z: 2 }, yaw: 0 },
    );
    const self = new HumanPerformanceState({
      seed: "unit", performers: [], props: [prop], composition: { type: "parallel", parts: [] },
    });
    const state = self.props[0]!;
    state.travel = (t: number) => ({ crank: 30 * t });
    const readPedal = prepareHumanPropSite(state, state.frame, "pedal");
    const readGrip = prepareHumanPropSite(state, state.frame, "grip");
    const readMissing = prepareHumanPropSite(state, state.frame, "missing");
    const times: readonly number[] = [0, 1, 2, 3, 3, 2, 1, 0, 2, 0, 3, 1, 1];
    for (const t of times) {
      const before = { ...counts };
      const expected = pedalAt(30 * t).frame.translation;
      const world = { x: 1 + expected.x, y: expected.y, z: 2 + expected.z };
      assert.ok(vclose(requireMotionValue(readPedal(t)).position, world, 1e-12), `pedal ${t}`);
      assert.deepEqual(counts, { site: before.site + 1, articulate: before.articulate }, `pedal ${t}`);
      assert.ok(vclose(requireMotionValue(readGrip(t)).position, world, 1e-12), `grip ${t}`);
      assert.deepEqual(counts, { site: before.site + 2, articulate: before.articulate + 1 }, `grip ${t}`);
      const missing = readMissing(t);
      assert.equal(missing.value, null);
      assert.equal(readMotionFinding(missing).axis, "point");
    }
  });

  test("a replacement anchor with the same site id keeps the carrier and pedal rotations live", (): void => {
    let prepares: number = 0;
    let projections: number = 0;
    let full: number = 0;
    let offset: number = 0;
    type Reader = ReturnType<typeof prepareHumanPropSite>;
    function wheel(anchor: number, selective: boolean): Reader {
      function pedal(turn: number): IAutoMovieAffordance {
        // One quarter turn about the local X axis carries +Y into +Z.
        return {
          id: "pedal", kind: "pedal", extent: null,
          frame: {
            translation: { x: anchor, y: turn === 0 ? 1 : 0, z: turn === 0 ? 0 : 1 },
            rotation: turn === 0 ? identity : { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
            scale: { x: 1, y: 1, z: 1 },
          },
        };
      }
      const model: IAutoMovieMotionHumanObject.IModel = {
        affordances: [pedal(0)],
        articulate(travel: Readonly<Record<string, number>>): IAutoMovieMotionHumanObject.IModel {
          ++full;
          return { affordances: [pedal(travel.turn ?? 0)] };
        },
        prepareArticulateSite: selective ? (): IAutoMovieMotionHumanProp["articulateSite"] => {
          ++prepares;
          return (name: string, travel: Readonly<Partial<Record<string, number>>>): IAutoMovieAffordance | undefined => {
            ++projections;
            return name === "pedal" ? pedal(travel.turn ?? 0) : undefined;
          };
        } : undefined,
      };
      const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
        "bicycle", model, { type: "floor", at: { x: 0, y: 0, z: 0 }, yaw: 0 },
      );
      const self: HumanPerformanceState = new HumanPerformanceState({
        seed: "unit", performers: [], props: [prop], composition: { type: "parallel", parts: [] },
      });
      const state: (typeof self.props)[number] = self.props[0]!;
      state.travel = (time: number): Record<string, number> => ({ turn: time === 0 ? 0 : 90 });
      return prepareHumanPropSite(state, (time: number): IAutoMovieRigidTransform => ({
        position: { x: offset + time, y: 0, z: 4 },
        rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      }), "pedal");
    }
    const original: Reader = wheel(0.25, true);
    const revised: Reader = wheel(0.75, true);
    const reference: Reader = wheel(0.75, false);
    const times: readonly number[] = [0, 1, 1, 0, 2, 1, 0, 1];
    for (const time of times) {
      const old: IAutoMovieRigidTransform = requireMotionValue(original(time));
      const current: IAutoMovieRigidTransform = requireMotionValue(revised(time));
      assertDeepClose(current, requireMotionValue(reference(time)), "articulated frame", 0);
      // A +90 degree carrier yaw maps +Z to +X and +X to -Z in metres.
      assert.ok(vclose(current.position, {
        x: offset + time + (time === 0 ? 0 : 1), y: time === 0 ? 1 : 0, z: 3.25,
      }, 1e-12));
      assert.ok(Math.abs(old.position.z - 3.75) <= 1e-12);
      assertDeepClose(current.rotation, time === 0
        ? { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
        : { x: 0.5, y: 0.5, z: -0.5, w: 0.5 }, "carrier then local rotation", 1e-12);
      offset += 0.5;
    }
    assert.equal(prepares, 2);
    assert.equal(full, times.length);
    assert.equal(projections, 2 * times.length);
  });
});
