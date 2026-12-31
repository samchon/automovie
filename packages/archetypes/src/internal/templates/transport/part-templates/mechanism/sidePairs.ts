/** The left and the right name of each mirrored pair, as `Spin` gives `leftSpin` and `rightSpin`. */
export function sidePairs(...names: readonly string[]): readonly (readonly [string, string])[] {
  return names.map((name): readonly [string, string] => [`left${name}`, `right${name}`]);
}
