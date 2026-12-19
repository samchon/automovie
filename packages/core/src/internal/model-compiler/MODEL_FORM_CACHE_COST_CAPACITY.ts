/**
 * Default global form-cache capacity in deterministic geometric payload bytes.
 *
 * This is the `kGlobalCacheSize` budget of MuJoCo
 * `da8449a12f4ced1b41fbb8418b863ef437037957`
 * (`src/user/user_api.cc`, `500 * (1 << 20)` bytes) for its global compiler
 * asset cache. {@link measureModelFormCost} reports the same unit, so the
 * default needs no unit conversion.
 */
export const MODEL_FORM_CACHE_COST_CAPACITY: number = 500 * (1 << 20);
