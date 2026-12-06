import type { AutoMovieToneMapping } from "@automovie/interface";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFilmResponse } from "../index";

type Rgb = [number, number, number];

type Sample = "grey" | "shadow" | "ember" | "sky";

interface IToneCase {
  curve: AutoMovieToneMapping;
  sample: Sample;
  expected: Rgb;
}

const samples: Record<Sample, Rgb> = {
  grey: [0.18, 0.18, 0.18],
  shadow: [0.02, 0.01, 0.005],
  ember: [4, 0.4, 0.05],
  sky: [0.1, 0.2, 6],
};

// Evaluated independently from the column-major GLSL in three.js r187.
const references: readonly IToneCase[] = [
  {
    curve: "acesFilmic",
    sample: "grey",
    expected: [0.49898778363216206, 0.4989877836321622, 0.4989854753429978],
  },
  {
    curve: "agx",
    sample: "grey",
    expected: [0.5005479114395046, 0.5004979845313973, 0.5004945413996932],
  },
  {
    curve: "neutral",
    sample: "grey",
    expected: [0.41002090229764787, 0.41002090229764787, 0.41002090229764787],
  },
  {
    curve: "acesFilmic",
    sample: "shadow",
    expected: [0.07400694112280226, 0.03199712156057818, 0.012288854099311276],
  },
  {
    curve: "agx",
    sample: "shadow",
    expected: [0.13801228139021401, 0.06730252624935162, 0.022777463970228447],
  },
  {
    curve: "neutral",
    sample: "shadow",
    expected: [0.1291474431258032, 0.06250552271306303, 0.002018750000000002],
  },
  {
    curve: "acesFilmic",
    sample: "ember",
    expected: [0.9999999999999999, 0.8146414135948662, 0.5109591669572786],
  },
  {
    curve: "agx",
    sample: "ember",
    expected: [0.9999999999999999, 0.7347162958385889, 0.605866661438401],
  },
  {
    curve: "neutral",
    sample: "ember",
    expected: [0.9926154021245365, 0.6394525164307998, 0.5896438324446598],
  },
  {
    curve: "acesFilmic",
    sample: "sky",
    expected: [0.7586758669571483, 0.6147456439289629, 0.9999999999999999],
  },
  {
    curve: "agx",
    sample: "sky",
    expected: [0.6495971058922253, 0.7649804891419841, 0.9999999999999999],
  },
  {
    curve: "neutral",
    sample: "sky",
    expected: [0.6860008736763656, 0.6928124630644026, 0.9953311334382869],
  },
];

function respond(toneMapping: AutoMovieToneMapping, color: Rgb): Rgb {
  return AutoMovieEngineFilmResponse.respondAutoMovieFilmColor({
    color,
    optics: { ev100: -Math.log2(1.2), toneMapping },
  });
}

function decode(encoded: number): number {
  return encoded <= 0.04045
    ? encoded / 12.92
    : ((encoded + 0.055) / 1.055) ** 2.4;
}

/** Measures opponent hue independent of common channel scale and offset. */
function hue(color: readonly number[]): number {
  const [red, green, blue]: readonly number[] = color;
  return (
    (Math.atan2(Math.sqrt(3) * (green! - blue!), 2 * red! - green! - blue!) *
      180) /
    Math.PI
  );
}

describe("film tone mapping", (): void => {
  test(
    "maps neutral, shadow, and saturated colors to the reference curves",
    (): void => {
      for (const { curve, sample, expected } of references) {
        const observed: Rgb = respond(curve, samples[sample]);
        for (const channel of [0, 1, 2] as const)
          assert(
            Math.abs(observed[channel] - expected[channel]) < 1e-12,
            `${curve} ${sample} channel ${channel}: ${observed[channel]} != ${expected[channel]}`,
          );
      }
    },
  );
  test(
    "neutral tone mapping preserves the linear hue of saturated highlights",
    (): void => {
      for (const sample of ["ember", "sky"] as const) {
        const expected: number = hue(samples[sample]);
        const neutral: number = hue(
          respond("neutral", samples[sample]).map(decode),
        );
        const aces: number = hue(respond("acesFilmic", samples[sample]).map(decode));
        assert(Math.abs(neutral - expected) < 1e-9, `${sample} neutral hue`);
        assert(Math.abs(aces - expected) > 10, `${sample} ACES hue shift`);
      }
    },
  );
});
