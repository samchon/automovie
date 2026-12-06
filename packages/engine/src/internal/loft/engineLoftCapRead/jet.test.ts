import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineLoftAdmissionError } from "../AutoMovieEngineLoftAdmissionError";
import { jet } from "./jet";

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: {
    end: "top",
    point: [0, 12, 0],
    source: {
      station: 12,
      adjacent: 10,
      axis: { at: () => ({ origin: [0, 12, 0], u: [1, 0, 0], v: [0, 0, 1] }) },
      point: [0, 12, 0],
      boundary: "",
      scalar: "",
    },
  },
};

describe("jet", () => {
  test("reads no cap jet inside the layers or past the retained source", () => {
    assert.equal(jet(chain, 5), null);
    assert.equal(jet(chain, 13), null);
  });

  test("refuses the collapsed pole itself before reading any native view", () => {
    assert.throws(
      () => jet(chain, 12),
      (error: unknown): boolean =>
        error instanceof AutoMovieEngineLoftAdmissionError &&
        error.message === "The collapsed original pole has no regular physical2 chart.",
    );
  });
});
