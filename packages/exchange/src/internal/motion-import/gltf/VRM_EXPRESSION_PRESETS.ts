/**
 * Preset expression names of VRM 1.0, and whether a VRM animation may drive them.
 *
 * Gaze presets belong to the animation's `lookAt` member.
 *
 * @reference [VRM Specification](https://github.com/vrm-c/vrm-specification): VRM 1.0 preset expressions and animation targets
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
