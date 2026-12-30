import type { IAutoMovieRigForm } from "@automovie/interface";

/** A prepared form owns at most this many sampled control values until released. */
export const FORM_SAMPLE_LIMIT: number = 64;

/** Keep the last distinct clamped values used by this reader, including failed builds. */
export function prepareFormSamples<T extends object>(
  form: IAutoMovieRigForm,
  build: (value: number) => T,
  limit: number = FORM_SAMPLE_LIMIT,
): { read(value: number): T; clear(): void } {
  const first: number = form.rows[0]?.at ?? 0;
  const last: number = form.rows[form.rows.length - 1]?.at ?? 0;
  const samples = new Map<number | "-0", T>();
  return {
    read(raw) {
      const value: number = raw <= first ? first : raw >= last ? last : raw;
      const key: number | "-0" = Object.is(value, -0) ? "-0" : value;
      const found = samples.get(key);
      if (found) samples.delete(key);
      const sample = found ?? build(value);
      if (samples.size >= limit) samples.delete(samples.keys().next().value!);
      samples.set(key, sample);
      return sample;
    },
    clear() {
      samples.clear();
    },
  };
}
