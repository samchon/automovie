import type {
  AutoMovieTextureMediaType,
  IAutoMovieAssetProvenance,
  IAutoMovieTextureClosureInput,
  IAutoMovieTextureImageFacts,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checkAsset } from "./checkAsset";

const use = { production: "film", consumer: { kind: "material-texture", id: "oak" } };
const png = { mediaType: "image/png", width: 512, height: 256 } as IAutoMovieTextureImageFacts;

function check(over: { uses?: object[]; facts?: IAutoMovieTextureImageFacts | undefined; registered?: boolean }): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  const record = { uses: over.uses ?? [use] } as unknown as IAutoMovieAssetProvenance;
  checkAsset({
    asset: "oak.png",
    path: "$m.baseColorTexture",
    consumer: { kind: "material-texture", id: "oak" },
    media: new Set<AutoMovieTextureMediaType>(["image/png", "image/jpeg"]),
    out: out as unknown as IAutoMovieViolationCollector,
    input: { production: "film", facts: () => ("facts" in over ? over.facts : png) } as unknown as IAutoMovieTextureClosureInput,
    records: new Map(over.registered === false ? [] : [["oak.png", record]]),
  } as Parameters<typeof checkAsset>[0]);
  return items;
}

describe("checkAsset", (): void => {
  test("a registered, used, readable image of a sampled type and size passes", (): void => {
    assert.deepEqual(check({}), []);
  });

  test("an unregistered asset stops at registration", (): void => {
    assert.deepEqual(check({ registered: false }), [["$m.baseColorTexture", "oak.png"]]);
  });

  test("a missing ledger use is reported and the image is still read", (): void => {
    assert.deepEqual(check({ uses: [{ ...use, production: "other" }], facts: undefined }), [
      ["$m.baseColorTexture", "oak"],
      ["$m.baseColorTexture", "oak.png"],
    ]);
  });

  test("a media type the slot cannot sample stops before the size", (): void => {
    assert.deepEqual(check({ facts: { mediaType: "image/webp", width: 0, height: 0 } as IAutoMovieTextureImageFacts }), [["$m.baseColorTexture", "image/webp"]]);
  });

  test("each edge must be positive and within the portable limit", (): void => {
    assert.deepEqual(check({ facts: { mediaType: "image/png", width: 0, height: 8193 } as IAutoMovieTextureImageFacts }), [
      ["$m.baseColorTexture.width", 0],
      ["$m.baseColorTexture.height", 8193],
    ]);
    assert.deepEqual(check({ facts: { mediaType: "image/png", width: 8192, height: 1 } as IAutoMovieTextureImageFacts }), []);
  });
});
