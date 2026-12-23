/**
 * How far the mouth's floor follows the jaw, from the front of the mouth back.
 *
 * Each row holds a depth behind the lower incisors' edge, in lengths of the
 * lower arch, and the jaw's share of the floor there. The arch runs from that
 * edge to the back of the last molar. The floor is soft tissue slung between
 * the mandible and the throat, so the jaw's share falls towards the throat as
 * it does in the skin beneath it. A share holds past the last row.
 *
 * Derived by `convertHumanFaceLaws` from the jaw weights of the oral cavity's
 * median vertices below the lower teeth.
 *
 * ESTIMATE: the first row is the mandible itself. HM08 blends its cavity there
 * and has no gum.
 *
 * @reference MakeHuman HM08 (CC0) with the `jaw` bone's subtree in MPFB2
 *   d9648f3, `src/mpfb/data/rigs/standard/weights.default.json` (CC0).
 */
export const HUMAN_MOUTH_FLOOR: readonly (readonly [
  depth: number,
  share: number,
])[] = [
  [0, 1],
  [0.246, 0.905],
  [0.51, 0.794],
  [0.835, 0.411],
  [1.475, 0.025],
  [1.612, 0],
];
