import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchMath } from "../test/watchMath";
import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";
import { selectInstancePrototype } from "./selectInstancePrototype";

const seededValue = AutoMovieGeometryMath.seededValue;

const OAK = { id: "oak", model: "tree/oak", weight: 3 };
const ELM = { id: "elm", model: "tree/elm", weight: 1 };

describe("prepareSelectInstancePrototype", () => {
  const select = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [OAK, ELM] });

  test("returns an explicitly named prototype", () => {
    assert.equal(select(0, "elm"), ELM);
    assert.throws(() => select(4, "ash"), /slot 4 references missing prototype "ash"/);
  });

  test("draws a slot's prototype by weight from its seeded value", () => {
    for (let slot = 0; slot < 64; ++slot) {
      // The oak covers the first three quarters of the unit draw.
      const want = seededValue(7, slot, 0x70726f74) * 4 < 3 ? OAK : ELM;
      assert.equal(select(slot, undefined), want, `slot ${slot}`);
    }
  });

  test("refuses to draw from weights that give no share, but keeps named choices", () => {
    const bare = { ...ELM, weight: 0 };
    const zero = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [{ ...OAK, weight: 0 }, bare] });
    assert.throws(() => zero(2, undefined), /"grove" slot 2 draws among 2 prototypes whose weights are all zero/);
    assert.equal(zero(2, "elm"), bare);
    for (const weight of [-1, Infinity]) {
      const broken = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [OAK, { ...ELM, weight }] });
      assert.throws(() => broken(0, undefined), /prototype "elm" has weight/);
    }
  });

  test("refuses every slot of a population with an empty prototype list", () => {
    const none = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [] });
    assert.throws(() => none(0, undefined), /Population "grove" has no prototype choices/);
  });

  describe("beside an exact draw", () => {
    /** Walk the table in whole numbers: the first whose end lies above the draw's share of the total. */
    function walk(weights: readonly bigint[], slot: number): number {
      // A draw is a whole number of 2^32-ths.
      const draw: bigint = BigInt(seededValue(7, slot, 0x70726f74) * 4_294_967_296);
      const total: bigint = weights.reduce((sum, weight) => sum + weight, 0n);
      let end: bigint = 0n;
      return weights.findIndex((weight) => draw * total < (end += weight) << 32n);
    }
    // Each weight with the power of two that makes it whole.
    const tables: readonly (readonly [string, readonly number[], number])[] = [
      ["equal shares", new Array<number>(16).fill(1), 0],
      ["decimal shares", [0.1, 0.2, 0.3, 0.1, 0.7, 0.05], 60],
      ["shares of great range", [2 ** -40, 1, 2 ** 40, 3, 2 ** -40], 40],
      ["shares with empty ones between them", [0, 1, 0, 0, 2, 0], 0],
      ["a total beyond the range", [1.5e308, 1e308, 1.7e308], 0],
      ["the least numbers", [1, 3, 2, 5].map((times) => times * Number.MIN_VALUE), 1074],
    ];
    for (const [name, weights, power] of tables)
      test(`draws ${name} as whole numbers do`, () => {
        const prototypes = weights.map((weight, i) => ({ id: `p${i}`, model: `m${i}`, weight }));
        const population = { id: "grove", seed: 7, prototypes };
        const whole: bigint[] = weights.map((weight) =>
          // One factor alone would leave the range for the least numbers.
          BigInt(weight * 2 ** Math.min(power, 1000) * 2 ** Math.max(0, power - 1000)));
        const draw = prepareSelectInstancePrototype(population);
        for (let slot: number = 0; slot < 512; ++slot) {
          const want = prototypes[walk(whole, slot)];
          assert.equal(draw(slot, undefined), want, `slot ${slot}`);
          assert.equal(selectInstancePrototype(population, slot), want, `slot ${slot} alone`);
        }
      });
  });

  test("reads the weights once for all slots, by halves, and none for a named model", () => {
    const SLOTS: number = 64;
    for (const count of [8, 16]) {
      let reads: number = 0;
      const prototypes = Array.from({ length: count }, (_, i) => ({
        id: `p${i}`,
        model: `m${i}`,
        get weight(): number {
          ++reads;
          return 1;
        },
      }));
      const population = { id: "grove", seed: 7, prototypes };
      const draw = prepareSelectInstancePrototype(population);
      for (let slot: number = 0; slot < SLOTS; ++slot) {
        assert.equal(draw(slot, "p3"), prototypes[3]);
        assert.equal(selectInstancePrototype(population, slot, "p3"), prototypes[3]);
      }
      assert.equal(reads, 0);

      draw(0, undefined);
      assert.equal(reads, count);
      for (let slot: number = 0; slot < SLOTS; ++slot) {
        const calls = watchMath("floor", (): void => void draw(slot, undefined));
        assert.deepEqual(calls.slice(0, 3), [7, slot, 0x70726f74].map((x) => [x / 2 ** 32]));
        const midpoints = calls.length - 3;
        assert.equal(midpoints, Math.log2(count));
        assert.ok(midpoints <= Math.log2(count), `${midpoints} midpoints`);
      }
      assert.equal(reads, count);
      // One table for each slot reads its weights each time.
      reads = 0;
      for (let slot: number = 0; slot < SLOTS; ++slot)
        assert.equal(selectInstancePrototype(population, slot), draw(slot, undefined));
      assert.equal(reads, SLOTS * count);
    }
  });
});
