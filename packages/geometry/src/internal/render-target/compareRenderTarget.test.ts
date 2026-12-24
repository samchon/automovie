import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieRenderReport,
  IAutoMovieRenderTarget,
} from "@automovie/interface";

import { compareRenderTarget } from "./compareRenderTarget";
import { sealRenderTarget } from "./sealRenderTarget";

const digest = (digit: string): string => "sha256:" + digit.repeat(64);
const seal = (settings: object = {}, assets = [{ path: "wall.png", digest: digest("a") }]) =>
  sealRenderTarget({
    renderer: { api: "webgl2", vendor: "any", device: "any" },
    settings: {
      width: 640, height: 360, pixelRatio: 1, shadowType: "none", toneMapping: "none", exposure: 1, ...settings,
    } as IAutoMovieRenderTarget["settings"],
    assets,
    textureDigest: digest("0"),
  });
const compare = (reported: IAutoMovieRenderTarget, current: IAutoMovieRenderTarget) =>
  compareRenderTarget({ report: { target: reported } as IAutoMovieRenderReport, current });

test("equal targets are fresh and share one digest", (): void => {
  assert.equal(seal().digest, seal().digest);
  assert.deepEqual(compare(seal(), seal()), { fresh: true, drift: [] });
});

test("a setting this code has never heard of still tells two targets apart", (): void => {
  const plain = seal();
  const sampled = seal({ antialias: { samples: 4 } });
  assert.notEqual(plain.digest, sampled.digest);
  assert.deepEqual(compare(plain, sampled).drift, [
    { field: "settings.antialias", reported: "absent", current: '{"samples":4}' },
  ]);
  assert.deepEqual(compare(sampled, seal({ antialias: { samples: 8 } })).drift, [
    { field: "settings.antialias.samples", reported: "4", current: "8" },
  ]);
});

test("assets are compared by path", (): void => {
  const other = seal({ width: 320 }, [{ path: "floor.png", digest: digest("b") }]);
  assert.deepEqual(compare(seal(), other).drift, [
    { field: 'assets["floor.png"]', reported: "absent", current: digest("b") },
    { field: 'assets["wall.png"]', reported: digest("a"), current: "absent" },
    { field: "settings.width", reported: "640", current: "320" },
  ]);
});
