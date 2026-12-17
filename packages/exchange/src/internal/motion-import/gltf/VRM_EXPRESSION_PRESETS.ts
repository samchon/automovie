/**
 * Preset expression names of VRM 1.0, and whether a VRM animation may drive them.
 *
 * Gaze presets belong to the animation's `lookAt` member.
 *
 * Reference: `expressions.md` of `VRMC_vrm-1.0` and "Expressions" of
 * `VRMC_vrm_animation-1.0` in vrm-c's `vrm-specification` at 94e82dd346.
 */
export const VRM_EXPRESSION_PRESETS: ReadonlyMap<string, boolean> = new Map([
  ["happy", true],
  ["angry", true],
  ["sad", true],
  ["relaxed", true],
  ["surprised", true],
  ["aa", true],
  ["ih", true],
  ["ou", true],
  ["ee", true],
  ["oh", true],
  ["blink", true],
  ["blinkLeft", true],
  ["blinkRight", true],
  ["neutral", true],
  ["lookUp", false],
  ["lookDown", false],
  ["lookLeft", false],
  ["lookRight", false],
]);
