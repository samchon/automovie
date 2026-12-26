import type { IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

/** The drawn points of a piece, whose plates stay within `limit` of their cells. */
const near = (
  params: AutoMovieArchetypeArmour.IParams,
  parts: readonly string[],
  limit: number,
  states: readonly IAutoMovieModelReader.IState[] = [],
): (part: string) => readonly IAutoMovieVector3[] =>
  assertDetailNear((options: AutoMovieArchetypeDetail.IOptions) =>
    AutoMovieArchetypeArmour.create({ ...params, ...options }, 1), parts, limit, states);

describe("armour in high detail", (): void => {
  test("doubles the brow band of a helmet and thins its skull above", (): void => {
    const thickness = 0.002;
    const points = near(
      { kind: "closedHelmet", model: "met26508", thickness },
      ["bowl", "upper", "lower", "visor", "visor-left", "visor-right", "visor-left-pin", "visor-right-pin"],
      0.004, [{ visor: [35] }],
    );
    const bowl = points("bowl");
    const [foot, crown] = [Math.min(...bowl.map(({ y }) => y)), Math.max(...bowl.map(({ y }) => y))];
    const { width } = AutoMovieArchetypeArmour.MODELS.closedHelmet.met26508;
    /** How far the wall at the side stands within the ellipse of its outer surface. */
    const inset = (low: number, high: number): number => {
      const half: number = width! / 2 / AutoMovieArchetypeArmour.BUILD.visor.proud;
      return Math.min(...bowl.filter(({ y, z }) => {
        const up: number = (y - foot) / (crown - foot);
        return Math.abs(z) < 0.002 && up > low - 1e-6 && up < high + 1e-6;
      }).map(({ x, y }) => half * Math.sqrt(1 - ((y - foot) / (crown - foot)) ** 2) - Math.abs(x)));
    };
    assert.ok(inset(0, 0.09) < 0.1 * thickness, String(inset(0, 0.09)));
    assert.ok(inset(0.12, 0.48) > 0.2 * thickness, String(inset(0.12, 0.48)));
  });

  test("rolls the edges of a brim and of a limb's two halves", (): void => {
    near({ kind: "brimmedHelmet", model: "met26512", thickness: 0.002 }, ["bowl", "brim"], 0.004);
    near({ kind: "greave", model: "met22970", thickness: 0.0015 }, ["guard", "guard-back"], 0.004, [{ open: [60] }]);
  });

  test("hems the plates of a cuirass", (): void => {
    near({ kind: "cuirass", model: "met23084" }, [
      "front", "back", "left", "right", "left-strap", "right-strap",
      "front-left-shoulder", "front-right-shoulder", "back-left-shoulder", "back-right-shoulder",
    ], 0.003, [{ open: [50] }]);
  });

  test("makes the fingers of a gauntlet of lames that slip under one another", (): void => {
    const thickness = 0.0015;
    const points = near({ kind: "gauntlet", model: "met23199", thickness },
      ["cuff", "hand", "fingers", "fingertips", "thumb", "thumb-tip"], 0.004, [{ fingers: [45], thumb: [30] }]);
    const fingers = points("fingers");
    const side: number = Math.max(...fingers.map(({ x }) => x));
    const low: number = Math.min(...fingers.map(({ y }) => y));
    const height: number = Math.max(...fingers.map(({ y }) => y)) - low;
    // Each of the four begins at the full width and ends half a wall within it.
    const wide = new Set(fingers.filter(({ x }) => x > side - 1e-9).map(({ y }) => Math.round(100 * (y - low) / height)));
    assert.deepEqual([...wide].sort((a, b) => a - b), [0, 25, 50, 75, 100]);
    assert.ok(fingers.some(({ x }) => Math.abs(x - (side - thickness / 2)) <= 1e-9));
  });
});
