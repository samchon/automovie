import assert from "node:assert/strict";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFlameCue,
  IAutoMovieModelPlace,
} from "@automovie/interface";
import { describe, test } from "vitest";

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
});
