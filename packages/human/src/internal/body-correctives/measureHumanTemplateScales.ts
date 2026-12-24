import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightRows } from "../body-weights/IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";

/**
 * Measure how thick each template joint's part is on the registered skin, as a
 * ratio of its thickness on the template.
 *
 * A correction is a length made on the template's limb. A limb of half the
 * thickness needs half of it at the same bend, so each part's displacements
 * take this ratio. Thickness is the root mean square distance of the part's
 * vertices from the line of its bone, each counted by its weight. A joint
 * without children takes its parent's line.
 *
 * @param joints The stored template's joints, parents first.
 * @param registration The template laid on the skin.
 * @returns One ratio per joint, 1 for a joint that carries no vertex.
 */
export function measureHumanTemplateScales(
  joints: readonly IHumanBodyWeightSource.IJoint[],
  { template, spline, positions }: IHumanBodyTemplateRegistration,
): number[] {
  const { starts, slots, weights }: IHumanBodyWeightRows = template.joints;
  const bound: number[][] = joints.map(({ position }) => [...position]);
  const laid: number[][] = bound.map((place: number[]): number[] =>
    spline.map(place, []),
  );
  const lines: number[] = joints.map((): number => -1);
  const own: (readonly [Float64Array, Float64Array])[] = [
    [axesOf(bound), new Float64Array(joints.length)],
    [axesOf(laid), new Float64Array(joints.length)],
  ];
  for (let v: number = 0; v + 1 < starts.length; ++v)
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
      const j: number = slots[k]!;
      if (lines[j] === -1) continue;
      add(own[0]!, bound[j]!, template.positions, v, j, weights[k]!);
      add(own[1]!, laid[j]!, positions, v, j, weights[k]!);
    }
  return joints.map((_, j: number): number => {
    const before: number = own[0]![1][j]!;
    return before > 0 ? Math.sqrt(own[1]![1][j]! / before) : 1;
  });

  /** Each joint's bone direction, from it to the middle of its children. */
  function axesOf(places: readonly number[][]): Float64Array {
    const axes: Float64Array = new Float64Array(3 * joints.length);
    const counts: Int32Array = new Int32Array(joints.length);
    joints.forEach((
      { parent }: IHumanBodyWeightSource.IJoint,
      j: number,
    ): void => {
      if (parent < 0) return;
      ++counts[parent]!;
      for (let k: number = 0; k < 3; ++k)
        axes[3 * parent + k] =
          axes[3 * parent + k]! + places[j]![k]! - places[parent]![k]!;
    });
    joints.forEach(
      ({ parent }: IHumanBodyWeightSource.IJoint, j: number): void => {
        const from: number = 3 * (counts[j] === 0 ? parent : j);
        if (from < 0) return;
        const [x, y, z]: number[] = [
          axes[from]!,
          axes[from + 1]!,
          axes[from + 2]!,
        ];
        const length: number = Math.hypot(x!, y!, z!);
        if (length === 0) return;
        axes.set([x! / length, y! / length, z! / length], 3 * j);
        lines[j] = j;
      },
    );
    return axes;
  }

  /** Add a vertex's squared distance from its joint's line. */
  function add(
    [axes, sums]: readonly [Float64Array, Float64Array],
    origin: readonly number[],
    points: ArrayLike<number>,
    v: number,
    j: number,
    weight: number,
  ): void {
    const x: number = points[3 * v]! - origin[0]!;
    const y: number = points[3 * v + 1]! - origin[1]!;
    const z: number = points[3 * v + 2]! - origin[2]!;
    const along: number =
      x * axes[3 * j]! + y * axes[3 * j + 1]! + z * axes[3 * j + 2]!;
    sums[j] =
      sums[j]! + weight * Math.max(0, x * x + y * y + z * z - along * along);
  }
}
