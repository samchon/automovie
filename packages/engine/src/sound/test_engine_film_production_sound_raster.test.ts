import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieProductionSoundPlan,
  IAutoMovieProductionSoundRaster,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../../../../test/src/support/archetypes/namedFacts";
import { productionSoundCompiled } from "../../../../test/src/support/engine/productionSoundCompiled";
import { productionSoundContract } from "../../../../test/src/support/engine/productionSoundContract";
import { productionSoundRefused } from "../../../../test/src/support/engine/productionSoundRefused";
import { productionSoundTimeline } from "../../../../test/src/support/engine/productionSoundTimeline";

/**
 * Actual mixed PCM becomes opaque evidence rasters with bounded drawable rows.
 *
 * Scenarios:
 *
 * 1. The existing sound-film mix produces correctly sized waveform/spectrogram
 *    bytes with opaque alpha.
 * 2. Invalid pixel dimensions and incomplete stereo frames retain their named
 *    refusals.
 * 3. Positive heights 1..3 preserve a visible centre row; very large finite peaks
 *    saturate the viewport without unbounded row traversal.
 * 4. Empty stereo input remains an opaque silent raster.
 * 5. Two impulses separated by half the transform period add on even bins and
 *    partly cancel on the odd bin only in the window containing both.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name checked waveform and spectrogram dimensions, malformed input cases, tiny drawable rows and the opaque silent baseline.
 * @evidence contracts/development/testing.md#behavioral-verification The test passes a real mixed output to the waveform and spectrogram methods and inspects dimensions, alpha and visible rows. It separately supplies malformed, silent, very large and tiny-display inputs.
 * @evidence contracts/development/testing.md#independent-expectations RGBA requires four bytes per pixel and opaque alpha 255. Incomplete stereo frames cannot supply both channels. For height one through three the integer center row is in bounds, and a finite peak beyond the viewport must paint within those rows. Empty audio keeps the opaque silent center. Half-period separation gives equal or opposing phases by bin parity, so the Hann tap magnitudes sum on even bins and subtract on the odd bin.
 */
export function test_engine_film_production_sound_raster(): void {
  const source: IAutoMovieCompiledShotSource = productionSoundCompiled();
  const plan: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
      timeline: productionSoundTimeline(),
      contracts: new Map([["sound-shot", productionSoundContract()]]),
      compiled: new Map([["sound-shot", source]]),
    });
  const mixed: IAutoMovieRenderedProductionSound =
    AutoMovieEngineSound.renderProductionSound({
      plan,
      // A 0.3 s 220 Hz line at 0.1 peak inside the caption's 0.4 s window.
      dialogue: new Map([
        [
          "line",
          Float32Array.from(
            { length: 14_400 },
            (_: unknown, index: number): number =>
              0.1 * Math.sin((2 * Math.PI * 220 * index) / 48_000),
          ),
        ],
      ]),
    });
  const waveform: IAutoMovieProductionSoundRaster =
    AutoMovieEngineSound.soundWaveform(mixed.pcm, 32, 16);
  const spectrogram: IAutoMovieProductionSoundRaster =
    AutoMovieEngineSound.soundSpectrogram(mixed.pcm, 8, 8);
  TestValidator.equals(
    "waveform and spectrogram expose sized opaque RGBA rasters",
    namedFacts([
      ["waveformRgba", (): boolean => waveform.rgba.length === 32 * 16 * 4],
      ["spectrogramRgba", (): boolean => spectrogram.rgba.length === 8 * 8 * 4],
      [
        "waveformRgbaValue",
        (): boolean =>
          waveform.rgba.every(
            (value: number, index: number): boolean =>
              index % 4 !== 3 || value === 255,
          ),
      ],
      [
        "spectrogramRgbaValue",
        (): boolean =>
          spectrogram.rgba.every(
            (value: number, index: number): boolean =>
              index % 4 !== 3 || value === 255,
          ),
      ],
    ]),
    {
      waveformRgba: true,
      spectrogramRgba: true,
      waveformRgbaValue: true,
      spectrogramRgbaValue: true,
    },
  );
  TestValidator.equals(
    "sound rasters reject malformed dimensions and PCM",
    namedFacts([
      [
        "refusedProductionSoundWaveformFirst",
        (): boolean =>
          productionSoundRefused(
            (): IAutoMovieProductionSoundRaster =>
              AutoMovieEngineSound.soundWaveform(mixed.pcm, 0, 10),
            "positive integers",
          ),
      ],
      [
        "refusedProductionSoundWaveformNew",
        (): boolean =>
          productionSoundRefused(
            (): IAutoMovieProductionSoundRaster =>
              AutoMovieEngineSound.soundWaveform(new Float32Array(1), 10, 10),
            "interleaved stereo",
          ),
      ],
      [
        "refusedProductionSoundSpectrogramNew",
        (): boolean =>
          productionSoundRefused(
            (): IAutoMovieProductionSoundRaster =>
              AutoMovieEngineSound.soundSpectrogram(
                new Float32Array(1),
                10,
                10,
              ),
            "interleaved stereo",
          ),
      ],
    ]),
    {
      refusedProductionSoundWaveformFirst: true,
      refusedProductionSoundWaveformNew: true,
      refusedProductionSoundSpectrogramNew: true,
    },
  );
  const silentColumn: IAutoMovieProductionSoundRaster =
    AutoMovieEngineSound.soundWaveform(new Float32Array(), 1, 8);
  // Scenarios:
  // 1. Both drawers reject non-integer viewport dimensions.
  // 2. A viewport whose packed RGBA count is unsafe refuses before allocation.
  for (const [name, raster] of [
    ["waveform", AutoMovieEngineSound.soundWaveform],
    ["spectrogram", AutoMovieEngineSound.soundSpectrogram],
  ] as const) {
    for (const size of [2.5, Number.POSITIVE_INFINITY])
      TestValidator.predicate(
        `${name} refuses dimension ${String(size)}`,
        productionSoundRefused(
          () => raster(mixed.pcm, size, 3),
          "positive integers",
        ),
      );
    TestValidator.predicate(
      `${name} refuses dimensions without a safe RGBA span`,
      productionSoundRefused(
        () => raster(mixed.pcm, Number.MAX_SAFE_INTEGER, 2),
        "safe RGBA byte count",
      ),
    );
  }
  const painted: Uint8Array<ArrayBufferLike> = silentColumn.rgba.subarray(
    4 * 4,
    4 * 4 + 3,
  );
  const background: Uint8Array<ArrayBufferLike> = silentColumn.rgba.subarray(
    0,
    3,
  );
  TestValidator.predicate(
    "silence has a contrasting centreline",
    painted.some(
      (value: number, index: number): boolean => value !== background[index],
    ),
  );
  for (const height of [1, 2, 3]) {
    const tiny: IAutoMovieProductionSoundRaster =
      AutoMovieEngineSound.soundWaveform(Float32Array.from([2, 2]), 1, height);
    const centre: number = Math.floor(height / 2) * 4;
    TestValidator.predicate(
      `height ${height} has a drawable centre row`,
      tiny.rgba[centre + 3] === 255 &&
        tiny.rgba
          .subarray(centre, centre + 3)
          .every(
            (value: number, index: number): boolean => value === painted[index],
          ),
    );
  }
  const saturated: IAutoMovieProductionSoundRaster =
    AutoMovieEngineSound.soundWaveform(Float32Array.from([3e38, 3e38]), 1, 8);
  for (let row: number = 0; row < 8; ++row)
    TestValidator.predicate(
      `large finite peak clips to viewport row ${row}`,
      saturated.rgba[row * 4 + 3] === 255 &&
        saturated.rgba
          .subarray(row * 4, row * 4 + 3)
          .every(
            (value: number, index: number): boolean => value === painted[index],
          ),
    );
  TestValidator.equals(
    "empty waveform is opaque silence",
    AutoMovieEngineSound.soundWaveform(new Float32Array(), 1, 1).rgba[3],
    255,
  );
  TestValidator.equals(
    "empty spectrum is opaque silence",
    [...AutoMovieEngineSound.soundSpectrogram(new Float32Array(), 1, 1).rgba],
    [0, 0, 180, 255],
  );
  const impulses: Float32Array = new Float32Array(257 * 2);
  impulses[0] = 1;
  impulses[128 * 2 + 1] = 1;
  // Column centers 0, 85 and 171 put the impulses at taps 128, (43, 171),
  // and 85 respectively. The middle-column phase separation is pi times
  // the bin index. Its even rows (96, 64, 32) add and its odd row (1) subtracts.
  const evenRow: number[] = [
    69, 184, 113, 255, 68, 184, 113, 255, 62, 179, 116, 255,
  ];
  const oddRow: number[] = [
    69, 184, 113, 255, 53, 172, 121, 255, 62, 179, 116, 255,
  ];
  TestValidator.equals(
    "spectral raster preserves the signed phase between two stereo impulses",
    [...AutoMovieEngineSound.soundSpectrogram(impulses, 3, 4).rgba],
    [...evenRow, ...evenRow, ...evenRow, ...oddRow],
  );
}
