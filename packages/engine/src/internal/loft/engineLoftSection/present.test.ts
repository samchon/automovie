import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { present } from "./present";

describe("present", () => {
  const layer = (sectionSource?: IAutoMovieLoftSectionSource.IEndpoint): IAutoMovieLoftChain.ILayer => ({
    y: 0,
    coefficients: [],
    slopes: [],
    ...(sectionSource === undefined ? {} : { sectionSource }),
  });
  const chain = (extra: Partial<IAutoMovieLoftChain>, layers = [layer(), layer()]): IAutoMovieLoftChain => ({
    name: "c",
    order: 1,
    rule: "polar",
    samples: 4,
    layers,
    ...extra,
  });

  test("finds no source on a plain chain", () => {
    assert.equal(present(chain({})), false);
  });

  test("finds a native source, declared spans or a layer's own source", () => {
    assert.equal(present(chain({ nativeSource: {} as IAutoMovieLoftSectionSource.ISource })), true);
    assert.equal(present(chain({ sectionSpans: [] })), true);
    assert.equal(present(chain({}, [layer(), layer({} as IAutoMovieLoftSectionSource.IEndpoint)])), true);
  });
});
