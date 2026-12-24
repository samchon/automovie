import type {
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";
import { weighHumanExpression } from "./weighHumanExpression";

/**
 * Keep the lips of every expression and of every pair of them on their own
 * side of the mouth, and close them for `mouthClose` at any jaw.
 *
 * Expressions add up. Where one of them alone crosses the lips
 * (`prepareHumanLipSeal`), its own target takes the parting. Where two cross
 * them together by more than `HUMAN_LIP_CLOSURE.cross`, a corrective takes it,
 * driven by the product of the two weights as a combination shape is. A pair of
 * closing expressions at weights `a` and `b` then leaves `(1 - a) (1 - b)` of the
 * resting gap.
 *
 * `mouthClose` seals the lips whatever the jaw does. HM08 draws it as the return
 * from the open jaw, which pushes the lips of a closed jaw through each other
 * by the whole opening. So the channel's own target closes the resting gap
 * alone, and keys that follow the product of the channel and the jaw's flexion
 * close what each jaw leaves open. HM08's return is not used, since it lifts the
 * skin under the lower lip as one block. A viseme opens the jaw too, and its
 * target may draw the lips together already. Where `mouthClose` then crosses
 * them, a corrective of the two takes it.
 *
 * Each corrective stores its shift before the skin turns and the normal that
 * it adds to the targets it corrects, as `prepareHumanJawTargets` stores them.
 *
 * @reference J. P. Lewis, K. Anjyo, T. Rhee, M. Zhang, F. Pighin and Z. Deng,
 *   Practice and Theory of Blendshape Facial Models, Eurographics 2014 STAR,
 *   doi:10.2312/egst.20141042: combination shapes driven by a product.
 * @param input The closure, the direct expressions, the jaw's poses and the
 *   target storer.
 * @returns The expressions with their own partings, then the correctives.
 */
export function prepareHumanMouthTargets(
  input: IHumanMouthTargetInput,
): IAutoMovieMeshMorphTarget[] {
  const { seal, positions, shape, jaw }: IHumanMouthTargetInput = input;
  const posed: Float64Array = Float64Array.from(positions);
  const shift: Float64Array = new Float64Array(positions.length);
  const parting: Float64Array = new Float64Array(3 * seal.vertices.length);

  /** Add a target's shifts, or those of some of its rows, to the rest skin. */
  function add(
    target: IAutoMovieMeshMorphTarget,
    rows: Iterable<number> = target.indices!.keys(),
  ): void {
    for (const row of rows) {
      const v: number = target.indices![row]!;
      for (let axis: number = 0; axis < 3; ++axis)
        posed[3 * v +
        axis]! += target.positions[3 * row +
        axis]!;
    }
  }
  function reset(
    target: IAutoMovieMeshMorphTarget,
    rows: Iterable<number> = target.indices!.keys(),
  ): void {
    for (const row of rows) {
      const v: number = target.indices![row]!;
      for (let axis: number = 0; axis < 3; ++axis)
        posed[3 * v +
        axis] = positions[3 * v +
        axis]!;
    }
  }
  /** Put a target's shifts, or a share of them, under the stored ones. */
  function carry(
    target: IAutoMovieMeshMorphTarget,
    weight: number,
    moved: Set<number>,
  ): void {
    target.indices!.forEach((v: number, row: number): void => {
      const [x, y, z]: number[] = [0, 1, 2].map(
        (axis: number): number => target.positions[3 * row + axis]!,
      );
      if (x === 0 && y === 0 && z === 0) return;
      moved.add(v);
      shift[3 * v]! += weight * x!;
      shift[3 * v + 1]! += weight * y!;
      shift[3 * v + 2]! += weight * z!;
    });
  }
  /** Store the gathered shifts less what the corrected targets shade already. */
  function store(
    moved: Set<number>,
    pose: Parameters<IHumanMouthTargetInput["shape"]>[2],
    shaded: readonly (readonly [target: IAutoMovieMeshMorphTarget, weight: number])[],
  ): Pick<IAutoMovieMeshMorphTarget, "indices" | "positions" | "normals"> {
    const list: number[] = [...moved].sort(
      (a: number, b: number): number => a - b,
    );
    const stored: ReturnType<IHumanMouthTargetInput["shape"]> = shape(
      shift,
      list,
      pose,
    );
    for (const v of list) shift.fill(0, 3 * v, 3 * v + 3);
    if (shaded.length > 0) {
      const rows: Map<number, number> = new Map(
        stored.indices.map((v: number, row: number): [number, number] => [
          v,
          row,
        ]),
      );
      for (const [target, weight] of shaded)
        target.indices!.forEach((v: number, from: number): void => {
          const row: number | undefined = rows.get(v);
          if (row === undefined) return;
          for (let axis: number = 0; axis < 3; ++axis)
            stored.normals[3 * row + axis]! -= weight * target.normals![3 * from + axis]!;
        });
    }
    return stored;
  }
  /** Take the written parting into the stored shifts. */
  function gather(
    moved: Set<number>,
    turnBack?: (v: number, shift: readonly number[], out: number[]) => void,
  ): void {
    const back: number[] = [0, 0, 0];
    seal.vertices.forEach((v: number, i: number): void => {
      const own: number[] = [parting[3 * i]!, parting[3 * i + 1]!, parting[3 * i + 2]!];
      if (Math.hypot(...own) <= SIGNIFICANT_SHIFT) return;
      if (turnBack) turnBack(v, own, back);
      moved.add(v);
      for (let axis: number = 0; axis < 3; ++axis)
        shift[3 * v + axis]! += (turnBack ? back : own)[axis]!;
    });
  }

  const edges: Set<number> = new Set(seal.edges);
  const drawn: IAutoMovieMeshMorphTarget | undefined = input.face.find(
    ({ name }): boolean => name === CLOSE,
  );
  const face: IAutoMovieMeshMorphTarget[] = [];
  const oral: IAutoMovieMeshMorphTarget[] = [];
  for (const target of input.face) {
    if (target !== drawn && !moves(target, edges)) {
      face.push(target);
      continue;
    }
    const moved: Set<number> = new Set();
    let own: IAutoMovieMeshMorphTarget | undefined = target;
    if (target === drawn) {
      seal.close(posed, parting);
      gather(moved);
      // Lips that touch at rest leave the channel nothing to close there.
      own =
        moved.size === 0 ? undefined : { name: CLOSE, ...store(moved, undefined, []) };
    } else {
      add(target);
      if (seal.crossing(posed) > SIGNIFICANT_SHIFT) {
        seal.part(posed, parting);
        carry(target, 1, moved);
        gather(moved);
        own = { ...target, ...store(moved, undefined, []) };
      }
      reset(target);
    }
    if (own === undefined) continue;
    face.push(own);
    oral.push(own);
  }

  // Most pairs leave the lips apart, which their edges alone tell.
  const rims: number[][] = oral.map(
    (target: IAutoMovieMeshMorphTarget): number[] =>
      [...target.indices!.keys()].filter((row: number): boolean =>
        edges.has(target.indices![row]!),
      ),
  );
  const correctives: IAutoMovieMeshMorphTarget[] = [];
  for (let i: number = 0; i < oral.length; ++i)
    for (let k: number = i + 1; k < oral.length; ++k) {
      const pair: [IAutoMovieMeshMorphTarget, IAutoMovieMeshMorphTarget] = [
        oral[i]!,
        oral[k]!,
      ];
      add(pair[0], rims[i]);
      add(pair[1], rims[k]);
      const crosses: boolean = seal.crossing(posed) > HUMAN_LIP_CLOSURE.cross;
      reset(pair[0], rims[i]);
      reset(pair[1], rims[k]);
      if (crosses) {
        add(pair[0]);
        add(pair[1]);
        const moved: Set<number> = new Set();
        seal.part(posed, parting);
        gather(moved);
        // The shaded surface is the whole mixture.
        for (const v of moved)
          for (let axis: number = 0; axis < 3; ++axis)
            posed[3 * v +
            axis]! += shift[3 * v +
            axis]!;
        const stored: ReturnType<typeof store> = store(
          moved,
          {
            at: (v, out): void => copy(posed, v, out),
            back: (_, normal, out): void => copy(normal, 0, out),
          },
          [
            [pair[0], 1],
            [pair[1], 1],
          ],
        );
        for (const v of moved)
          for (let axis: number = 0; axis < 3; ++axis)
            posed[3 * v +
            axis] = positions[3 * v +
            axis]!;
        correctives.push({
          name: `${pair[0].name}_${pair[1].name}`,
          ...stored,
          driver: {
            factors: [
              weighHumanExpression(pair[0].name),
              weighHumanExpression(pair[1].name),
            ],
          },
        });
        reset(pair[0]);
        reset(pair[1]);
      }
    }

  if (drawn && jaw) {
    const sealed: IAutoMovieMeshMorphTarget | undefined = face.find(
      ({ name }): boolean => name === CLOSE,
    );
    const { corrective, full, limit }: NonNullable<IHumanMouthTargetInput["jaw"]> = jaw;
    const levels: number[] = [0.5, 1, ...(limit > full ? [limit / full] : [])];
    const keys: IAutoMovieMeshMorphTarget[] = [];
    /** The weight of a key at a flexion over `full`. */
    function key(n: number, level: number): number {
      const [from, to, next]: (number | undefined)[] = [
        levels[n - 1] ?? 0,
        levels[n],
        levels[n + 1],
      ];
      if (level <= to!) return Math.max(0, (level - from!) / (to! - from!));
      return next === undefined
        ? 1
        : Math.max(0, (next - level) / (next - to!));
    }
    levels.forEach((level: number, n: number): void => {
      const active: (readonly [IAutoMovieMeshMorphTarget, number])[] = [
        [corrective, level],
      ];
      const { skin, turnBack }: ReturnType<typeof jaw.pose> = jaw.pose(
        level * full,
        active,
      );
      const moved: Set<number> = new Set();
      seal.close(skin, parting);
      gather(moved, turnBack);
      seal.vertices.forEach((v: number, i: number): void => {
        for (let axis: number = 0; axis < 3; ++axis)
          skin[3 * v + axis]! += parting[3 * i + axis]!;
      });
      if (sealed) {
        carry(sealed, -1, moved);
        active.push([sealed, 1]);
      }
      const stored: ReturnType<typeof store> = store(
        moved,
        { at: (v, out): void => copy(skin, v, out), back: turnBack },
        active,
      );
      const points: IAutoMovieDrivenCurvePoint[] = [
        { source: (levels[n - 1] ?? 0) * full, output: 0 },
        { source: level * full, output: 1 },
      ];
      if (n + 1 < levels.length)
        points.push({ source: levels[n + 1]! * full, output: 0 });
      keys.push({
        name: `${CLOSE}_jaw_${n + 1}`,
        ...stored,
        driver: {
          factors: [
            weighHumanExpression(CLOSE),
            { type: "joint", bone: "jaw", axis: "flexion", curve: { points } },
          ],
        },
      });
    });
    correctives.push(...keys);
    for (const [spoken, flexion] of jaw.speech) {
      const level: number = Math.max(0, flexion / full);
      const active: (readonly [IAutoMovieMeshMorphTarget, number])[] = [
        [corrective, level],
        [spoken, 1],
        ...(sealed ? [[sealed, 1] as const] : []),
        ...keys.map((target, n) => [target, key(n, level)] as const),
      ];
      const { skin, turnBack }: ReturnType<typeof jaw.pose> = jaw.pose(
        flexion,
        active,
      );
      if (seal.crossing(skin) <= HUMAN_LIP_CLOSURE.cross) continue;
      const moved: Set<number> = new Set();
      seal.part(skin, parting);
      gather(moved, turnBack);
      seal.vertices.forEach((v: number, i: number): void => {
        for (let axis: number = 0; axis < 3; ++axis)
          skin[3 * v + axis]! += parting[3 * i + axis]!;
      });
      correctives.push({
        name: `${CLOSE}_${spoken.name}`,
        ...store(moved, { at: (v, out): void => copy(skin, v, out), back: turnBack }, active),
        driver: {
          factors: [
            weighHumanExpression(CLOSE),
            weighHumanExpression(spoken.name),
          ],
        },
      });
    }
  }
  return [...face, ...correctives];
}

/** The channel that seals the lips. */
const CLOSE: string = "mouthClose";

/**
 * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
 * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
 */
const SIGNIFICANT_SHIFT: number = 1e-5;

function moves(
  target: IAutoMovieMeshMorphTarget,
  vertices: ReadonlySet<number>,
): boolean {
  return target.indices!.some((v: number, row: number): boolean =>
    vertices.has(v) &&
    (target.positions[3 * row] !== 0 || target.positions[3 * row + 1] !== 0 || target.positions[3 * row + 2] !== 0));
}

function copy(from: ArrayLike<number>, v: number, out: number[]): void {
  out[0] = from[3 * v]!;
  out[1] = from[3 * v + 1]!;
  out[2] = from[3 * v + 2]!;
}
