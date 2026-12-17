import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeBreadth,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieLoftChain,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootToeCapOf } from "../foot-toe-cap/humanFootToeCapOf";
import { humanFootToeChainOf } from "../foot-toe-chain/humanFootToeChainOf";
import { humanFootToeRootOf } from "../foot-toe-root/humanFootToeRootOf";
import { humanFootToeTaperPrepareTaper } from "../foot-toe-taper/humanFootToeTaperPrepareTaper";
import { humanFootToeStationsOf } from "./humanFootToeStationsOf";

test("a compact shaft preserves every section and a denser, ordered cap at any scale", (): void => {
  for (const count of [5, 19, 47]) {
    const base: number[] = humanFootToeStationsOf({ first: 10, cap: 11 }, count);
    assert.equal(base.length, count);
    assert.equal(base[0], 10);
    assert.equal(base.at(-1), 11);
    for (let i: number = 1; i < count; ++i)
      assert.ok(base[i]! > base[i - 1]!);
    for (let i: number = count - 3; i < count; ++i)
      assert.ok(base[i]! - base[i - 1]! < base[i - 1]! - base[i - 2]!);
    for (const scale of [0.25, 8]) {
      const scaled: number[] =
        humanFootToeStationsOf({ first: 10 * scale, cap: 11 * scale }, count);
      // Binary scaling is exact for these normal floating-point inputs.
      assert.deepEqual(scaled.map((s: number): number => s / scale), base);
    }
  }
  assert.ok(throwsError(() => humanFootToeStationsOf({ first: 1, cap: 1 }, 8), "interval"));
  assert.ok(throwsError(() => humanFootToeStationsOf({ first: 0, cap: 4 }, 4), "count"));
  assert.ok(throwsError(() => humanFootToeStationsOf(
    { first: 1, cap: 1 + Number.EPSILON }, 5,
  ), "precision"));
});

test("the onset of a round cap and a late web scale with the toe's measured radius", (): void => {
  // Choose the unconstrained transverse size so the depth after the toe's
  // depth ratio equals the spacing-limited width. A circular shaft closes
  // one radius before its apex, even below one millimetre.
  for (const radius of [0.25, 2, 8]) {
    const length: number = 10 * radius;
    const breadth: IAutoMovieHumanFootToeBreadth.IBreadth = {
      head: [0, 0, 0], tip: [length, 0, 0], length, tangent: [1, 0, 0],
      pointAt: (s: number): AutoMovieVector3Tuple => [s, 0, 0],
      taper: (): [number, number, number] => [1, 1, 1],
      shape: (): number => radius / HUMAN_FOOT_PRIOR_PRIOR.toes[1]!.depth,
      half: (): number => radius,
    };
    const cap: number = humanFootToeCapOf(breadth, 1);
    // The bracketing scan and forty bisections leave below 2^-45 of the line.
    assert.ok(nclose(cap, length - radius, length / 35184372088832));
    const first: number = humanFootToeRootOf(
      breadth, [[cap, 0, 0]], (): number => radius, cap,
    );
    assert.ok(nclose((cap - first) / radius, 0.5, 16 * Number.EPSILON));
  }
});

test("the exposed taper and the loft stay inside their measured station interval", (): void => {
  const small: ReturnType<typeof humanFootToeTaperPrepareTaper> =
    humanFootToeTaperPrepareTaper(1, 1, 0.125);
  const large: ReturnType<typeof humanFootToeTaperPrepareTaper> =
    humanFootToeTaperPrepareTaper(1, 32, 4);
  assert.deepEqual(small(0.75), large(24));
  assert.ok(small(0.75)[0] < 1);
  const toe: IAutoMovieHumanFootToeSpan.IToe = {
    name: "ray", order: 32, sections: 9, head: [0, 0, 0],
    tangent: [1, 0, 0], lateral: [0, 0, 1], pole: [12, 0, 0],
    first: 9, cap: 10, nail: { root: 9, edge: 10, width: 2 },
    size: (s: number): [number, number, number] => {
      assert.ok(s >= 9 && s <= 10);
      return [2, 2, 2];
    },
  };
  const chain: IAutoMovieLoftChain = humanFootToeChainOf(toe, "ray", 1);
  assert.equal(chain.layers.length, 9);
  assert.equal(chain.layers[0]!.y, 0);
  assert.equal(chain.layers.at(-1)!.y, 1);
});
