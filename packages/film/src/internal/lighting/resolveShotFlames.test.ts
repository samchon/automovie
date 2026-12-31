import assert from "node:assert/strict";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFlameCue,
  IAutoMovieModelPlace,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { indexMovedPlacements } from "../reader/indexMovedPlacements";
import { prepareCarriedLights } from "./prepareCarriedLights";
import { prepareFlames } from "./prepareFlames";
import { resolveShotFlames } from "./resolveShotFlames";

describe("resolveShotFlames (#8655)", (): void => {
  test("indexes draws, affordances, lights and placements once across validation, prepareFlames and prepareCarriedLights", (): void => {
    function runScale(count: number): {
      drawPlacementReads: number;
      affordanceReads: number;
      placementIdReads: number;
      lightIdReads: number;
      flames: number;
    } {
      let drawPlacementReads: number = 0;
      let affordanceReads: number = 0;
      let placementIdReads: number = 0;
      let lightIdReads: number = 0;

      const draws: IAutoMovieCompilerEnvironment.IDraw[] = [];
      const placements: IAutoMovieEnvironment.IPlacement[] = [];
      const lights: IAutoMovieEnvironmentLightSet.IEmitter[] = [];
      const cues: IAutoMovieFlameCue[] = [];

      for (let i: number = 0; i < count; ++i) {
        const nodeId = `candle-${i}`;
        const emitterId = `wick-${i}`;
        const lightId = `light-${i}`;
        const site: IAutoMovieModelPlace = {
          id: emitterId,
          frame: {
            translation: { x: 0, y: 0.2, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        } as unknown as IAutoMovieModelPlace;
        const model = {
          get affordances(): readonly IAutoMovieModelPlace[] {
            ++affordanceReads;
            return [site];
          },
        };
        draws.push({
          get placement(): string {
            ++drawPlacementReads;
            return nodeId;
          },
          model,
          frame: {
            position: { x: i, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        } as unknown as IAutoMovieCompilerEnvironment.IDraw);

        placements.push({
          get id(): string {
            ++placementIdReads;
            return nodeId;
          },
          path: [nodeId],
          iterations: [],
          frame: {
            position: { x: i, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        } as unknown as IAutoMovieEnvironment.IPlacement);

        lights.push({
          light: {
            get id(): string {
              ++lightIdReads;
              return lightId;
            },
            type: "point",
            color: { r: 1, g: 0.8, b: 0.5, hex: null },
            intensity: 12,
            transform: {
              translation: { x: i, y: 0.2, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
          practical: { entryId: nodeId, affordanceId: emitterId },
        } as unknown as IAutoMovieEnvironmentLightSet.IEmitter);

        cues.push({
          id: `flame-${i}`,
          node: nodeId,
          emitter: emitterId,
          light: lightId,
          seed: i + 1,
          size: { radius: 0.02, height: 0.06 },
        } as unknown as IAutoMovieFlameCue);
      }

      const lighting: IAutoMovieEnvironmentLightSet = {
        id: "set",
        lights,
      } as unknown as IAutoMovieEnvironmentLightSet;

      const resolved = resolveShotFlames(cues, draws, placements, lighting, 2);
      assert.equal(resolved.errors.length, 0);
      assert.equal(resolved.burning.length, count);

      const burn = prepareFlames(
        resolved.burning.map(({ cue }) => cue),
        draws,
        placements,
        lighting,
        resolved.burning,
      );
      const carry = prepareCarriedLights(draws, placements, resolved);
      const frame = burn(0.5, "right", []);
      const carried = carry(frame.lighting, [
        {
          placement: {
            id: "candle-0",
            path: ["candle-0"],
            iterations: [],
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          } as unknown as IAutoMovieEnvironment.IPlacement,
          root: {
            position: { x: 5, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          carried: () => ({
            position: { x: 5, y: 1.2, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          }),
        },
      ]);
      assert.ok(carried !== null);
      assert.equal(carried.lights[0]!.light.transform.translation.x, 5);
      return {
        drawPlacementReads,
        affordanceReads,
        placementIdReads,
        lightIdReads,
        flames: frame.flames?.length ?? 0,
      };
    }

    const n = runScale(10);
    const twoN = runScale(20);
    assert.equal(n.flames, 10);
    assert.equal(twoN.flames, 20);
    // Linear O(N) indexing (exact 1 draw.placement & 1 draw.model.affordances per draw), NOT O(N^2)!
    assert.equal(n.drawPlacementReads, 10);
    assert.equal(twoN.drawPlacementReads, 20);
    assert.equal(n.affordanceReads, 10);
    assert.equal(twoN.affordanceReads, 20);
    assert.ok(n.placementIdReads <= 12, `placementIdReads=${n.placementIdReads}`);
    assert.ok(twoN.placementIdReads <= 22, `placementIdReads=${twoN.placementIdReads}`);
  });

  test("skips carried light work without sockets", (): void => {
    const runWithLights = (
      bodyCount: number,
      mode: "empty" | "plain-point" | "attached",
    ): {
      readonly drawIndexReads: number;
      readonly placementIndexReads: number;
      readonly movedReads: number;
      readonly lightX: number | null;
    } => {
      let drawIndexReads: number = 0;
      let placementIndexReads: number = 0;
      let movedReads: number = 0;

      const draws: IAutoMovieCompilerEnvironment.IDraw[] = Array.from(
        { length: bodyCount },
        (_, i) => ({
          get placement(): string {
            ++drawIndexReads;
            return `prop-${i}`;
          },
          model: {
            affordances: [
              {
                id: "wick",
                frame: {
                  translation: { x: 0, y: 0.2, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            ],
          },
        }),
      ) as unknown as IAutoMovieCompilerEnvironment.IDraw[];

      const placements: IAutoMovieEnvironment.IPlacement[] = Array.from(
        { length: bodyCount },
        (_, i) => ({
          get id(): string {
            ++placementIndexReads;
            return `prop-${i}`;
          },
          path: [`prop-${i}`] as readonly [string, ...string[]],
          iterations: [],
          frame: {
            position: { x: i, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        }),
      ) as unknown as IAutoMovieEnvironment.IPlacement[];

      const lighting: IAutoMovieEnvironmentLightSet = {
        id: "set",
        image: null,
        lights:
          mode === "empty"
            ? []
            : [
                {
                  light: {
                    id: "lamp-0",
                    type: "point",
                    color: { r: 1, g: 0.9, b: 0.8, a: 1, hex: null },
                    intensity: 10,
                    transform: {
                      translation: { x: 0, y: 0.2, z: 0 },
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                      scale: { x: 1, y: 1, z: 1 },
                    },
                    range: 5,
                    castShadow: false,
                  },
                  practical:
                    mode === "attached"
                      ? {
                          entryId: "prop-0",
                          partId: "bulb",
                          materialId: "emissive",
                          affordanceId: "wick",
                          frame: {
                            position: { x: 0, y: 0, z: 0 },
                            rotation: { x: 0, y: 0, z: 0, w: 1 },
                          },
                        }
                      : null,
                  channels: [],
                },
              ],
      };

      const resolved = resolveShotFlames([], draws, placements, lighting, 2);
      const carry = prepareCarriedLights(draws, placements, resolved);
      const moved = Array.from({ length: bodyCount }, (_, i) => ({
        get placement() {
          ++movedReads;
          return {
            path: [`prop-${i}`] as readonly [string, ...string[]],
            iterations: [] as readonly number[],
          };
        },
        root: {
          position: { x: i + 10, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        carried: () => ({
          position: { x: i + 10, y: 1.2, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
      }));

      const outForward = carry(lighting, moved);
      const outReverse = carry(lighting, moved);
      assert.deepEqual(outReverse, outForward);
      return {
        drawIndexReads,
        placementIndexReads,
        movedReads,
        lightX: outForward?.lights[0]?.light.transform.translation.x ?? null,
      };
    };

    for (const count of [8, 16]) {
      // Empty light set and standalone plain point light (`practical: null`) skip BOTH lazy
      // placement/display indexes AND moved-body link reads completely (0 reads at N=8 and 2N=16)!
      const empty = runWithLights(count, "empty");
      assert.equal(empty.drawIndexReads, 0);
      assert.equal(empty.placementIndexReads, 0);
      assert.equal(empty.movedReads, 0);

      const plain = runWithLights(count, "plain-point");
      assert.equal(plain.drawIndexReads, 0);
      assert.equal(plain.placementIndexReads, 0);
      assert.equal(plain.movedReads, 0);
      assert.equal(plain.lightX, 0);

      // Attached practical socket DOES move with prop-0.
      const attached = runWithLights(count, "attached");
      assert.equal(attached.lightX, 10);
      assert.ok(attached.placementIndexReads > 0);
    }
  });

  test("shares a carried site between a light and its flame", (): void => {
    const runShared = (count: number): {
      readonly placementReads: number;
      readonly carriedCalls: number;
      readonly flamePositions: readonly { readonly x: number; readonly y: number; readonly z: number }[];
      readonly lightPositions: readonly { readonly x: number; readonly y: number; readonly z: number }[];
    } => {
      let placementReads: number = 0;
      let carriedCalls: number = 0;

      const draws: IAutoMovieCompilerEnvironment.IDraw[] = [];
      const placements: IAutoMovieEnvironment.IPlacement[] = [];
      const lights: IAutoMovieEnvironmentLightSet.IEmitter[] = [];
      const cues: IAutoMovieFlameCue[] = [];
      const movedRaw: {
        readonly placement: {
          readonly path: readonly [string, ...string[]];
          readonly iterations: readonly number[];
        };
        readonly root: {
          readonly position: { readonly x: number; readonly y: number; readonly z: number };
          readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
        };
        readonly carried: (site: { readonly id: string }) => {
          readonly position: { readonly x: number; readonly y: number; readonly z: number };
          readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
        } | null;
      }[] = [];

      for (let i: number = 0; i < count; ++i) {
        // Include a literal embedded-slash segment on i === 0 to verify slash keys stay distinct from multi-segment paths.
        const path: readonly [string, ...string[]] =
          i === 0 ? ["room/candle"] : ["room", `candle-${i}`];
        const nodeId: string = path.join("::");
        const emitterId: string = `wick-${i}`;
        const lightId: string = `light-${i}`;
        const site: IAutoMovieModelPlace = {
          id: emitterId,
          frame: {
            translation: { x: 0, y: 0.2, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        } as unknown as IAutoMovieModelPlace;
        draws.push({
          placement: nodeId,
          model: { affordances: [site] },
        } as unknown as IAutoMovieCompilerEnvironment.IDraw);
        placements.push({
          id: nodeId,
          path,
          iterations: [],
          frame: {
            position: { x: i, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        } as unknown as IAutoMovieEnvironment.IPlacement);
        lights.push({
          light: {
            id: lightId,
            type: "point",
            color: { r: 1, g: 0.8, b: 0.5, a: 1, hex: null },
            intensity: 12,
            transform: {
              translation: { x: i, y: 0.2, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            range: 6,
            castShadow: false,
          },
          practical: {
            entryId: nodeId,
            partId: "wick",
            materialId: "emissive",
            affordanceId: emitterId,
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          channels: [],
        });
        cues.push({
          id: `flame-${i}`,
          node: nodeId,
          emitter: emitterId,
          light: lightId,
          seed: i + 1,
          size: { radius: 0.02, height: 0.06 },
        } as unknown as IAutoMovieFlameCue);

        const siteCache = new WeakMap<
          object,
          {
            readonly position: { readonly x: number; readonly y: number; readonly z: number };
            readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
          } | null
        >();
        movedRaw.push({
          get placement() {
            ++placementReads;
            return { path, iterations: [] };
          },
          root: {
            position: { x: i + 5, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          carried(s) {
            if (siteCache.has(s)) return siteCache.get(s)!;
            ++carriedCalls;
            const out =
              s.id === emitterId
                ? {
                    position: { x: i + 5, y: 1.35, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  }
                : null;
            siteCache.set(s, out);
            return out;
          },
        });
      }

      const lighting: IAutoMovieEnvironmentLightSet = {
        id: "set",
        image: null,
        lights,
      };
      const resolved = resolveShotFlames(cues, draws, placements, lighting, 2);
      const burn = prepareFlames(
        resolved.burning.map(({ cue }) => cue),
        draws,
        placements,
        lighting,
        resolved.burning,
      );
      const carry = prepareCarriedLights(draws, placements, resolved);

      // Build ONE sample-local index shared across flames and carried lights!
      const movedIndex = indexMovedPlacements(movedRaw);
      const fire = burn(0.5, "right", movedRaw, null, movedIndex);
      const carried = carry(fire.lighting, movedRaw, null, movedIndex);
      assert.ok(carried !== null);
      return {
        placementReads,
        carriedCalls,
        flamePositions: fire.flames.map((f) => f.frame.position),
        lightPositions: carried.lights.map((l) => l.light.transform.translation),
      };
    };

    const at8 = runShared(8);
    const at16 = runShared(16);
    // Strictly O(N): 1 placement read and 1 carried() evaluation per prop across BOTH flames and lights!
    assert.equal(at8.placementReads, 8);
    assert.equal(at16.placementReads, 16);
    assert.equal(at8.carriedCalls, 8);
    assert.equal(at16.carriedCalls, 16);
    // Flame local offset (0, 0.35, 0) and carried light world position (i + 5, 1.35, 0) agree exactly.
    for (let i: number = 0; i < 8; ++i) {
      assert.ok(Math.abs(at8.flamePositions[i]!.y - 0.35) < 1e-12);
      assert.ok(Math.abs(at8.lightPositions[i]!.x - (i + 5)) < 1e-12);
      assert.ok(Math.abs(at8.lightPositions[i]!.y - 1.35) < 1e-12);
    }
  });
});
