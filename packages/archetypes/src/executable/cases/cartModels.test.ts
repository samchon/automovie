import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";

type Params = Partial<Record<AutoMovieArchetypeCart.Dimension, number>>;

/** What a read model states: the dimensions it fixes and those it bounds. */
const FIGURES = AutoMovieArchetypeCart.MODELS.figures as Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, number | undefined>>>>>
>;
const RANGES = AutoMovieArchetypeCart.MODELS.ranges as Readonly<
  Record<string, Readonly<Record<string, { minimum: number; maximum: number }>> | undefined>
>;
const BANDS = AutoMovieArchetypeCart.BANDS as unknown as Readonly<
  Record<string, Readonly<Record<string, { minimum: number; maximum: number }>>>
>;

function create(kind: string, model: string, params: Record<string, number>) {
  const given: Params = params;
  return AutoMovieArchetypeCart.create(
    {
      kind: kind as AutoMovieArchetypeCart.Kind,
      model: model as AutoMovieArchetypeCart.Model,
      ...given,
    },
    1,
  );
}

/** The axes a refusal names. */
function axes(refused: ReturnType<typeof create>): string[] {
  return refused.success ? [] : (refused.errors ?? []).map(({ axis }) => axis);
}

/**
 * A read cart model fixes the dimensions its source states and bounds the rest
 * it was made for. The SDK refuses a value for a fixed dimension or one outside
 * the model's range, naming that dimension, and admits both ends of every
 * dimension the model leaves free, within its range.
 */
describe.each(Object.entries(FIGURES))("a read %s model", (kind, models) => {
  for (const [model, figures] of Object.entries(models)) {
    const fixed: string[] = Object.entries(figures)
      .filter(([, figure]) => figure !== undefined)
      .map(([dimension]) => dimension);
    const ranges = RANGES[model] ?? {};

    for (const dimension of fixed)
      test(`${model} refuses a value for its fixed ${dimension}`, () => {
        const band = BANDS[kind]![dimension];
        const refused = create(kind, model, {
          [dimension]: band === undefined ? figures[dimension]! * 1.1 : band.maximum,
        });
        assert.equal(refused.success, false);
        assert.ok(axes(refused).includes(dimension), axes(refused).join(", "));
      });

    for (const [dimension, range] of Object.entries(ranges))
      test(`${model} refuses a ${dimension} outside its range and admits both ends of it`, () => {
        const step: number = (range.maximum - range.minimum) / 10 || 0.01;
        for (const value of [range.minimum - step, range.maximum + step]) {
          const refused = create(kind, model, { [dimension]: value });
          assert.equal(refused.success, false, `${dimension} ${value} is admitted`);
          assert.ok(axes(refused).includes(dimension), axes(refused).join(", "));
        }
        const band = BANDS[kind]![dimension];
        for (const value of [
          Math.max(range.minimum, band?.minimum ?? -Infinity),
          Math.min(range.maximum, band?.maximum ?? Infinity),
        ]) {
          const built = create(kind, model, { [dimension]: value });
          assert.equal(built.success, true, `${dimension} ${value}: ${axes(built).join(", ")}`);
        }
      });

    for (const [dimension, band] of Object.entries(BANDS[kind] ?? {})) {
      if (fixed.includes(dimension)) continue;
      const range = ranges[dimension];
      const lowest: number = Math.max(band.minimum, range?.minimum ?? -Infinity);
      const highest: number = Math.min(band.maximum, range?.maximum ?? Infinity);
      if (!(lowest <= highest)) continue;
      test(`${model} admits its free ${dimension} at both ends`, () => {
        for (const value of [lowest, highest]) {
          const built = create(kind, model, { [dimension]: value });
          assert.equal(built.success, true, `${dimension} ${value}: ${axes(built).join(", ")}`);
        }
      });
    }
  }
});
