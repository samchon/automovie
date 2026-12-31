import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySceneGraphOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieDrivenCurve,
  IAutoMovieMeshMorphTarget,
  IAutoMovieShapeWeight,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";
import { layHumanTurnCurves } from "./layHumanTurnCurves";
import { leastHumanShift } from "./leastHumanShift";
import { matchHumanShapes } from "./matchHumanShapes";
import { nameHumanAcross } from "./nameHumanAcross";
import { readHumanGain } from "./readHumanGain";
import { nameHumanMixture } from "./nameHumanMixture";
import { reflectHumanShape } from "./reflectHumanShape";
import { weighHumanExpression } from "./weighHumanExpression";

/**
 * Keep the lips of every expression and of every pair of them on their own
 * side of the mouth, and close them for `mouthClose` at any jaw or expression.
 *
 * Expressions add up. Where one of them alone crosses the lips
 * (`prepareHumanLipSeal`), its own target takes the parting. Where two cross
 * them together by more than `HUMAN_LIP_CLOSURE.cross`, a corrective takes it,
 * driven by the product of the two weights as a combination shape is. A pair of
 * closing expressions at weights `a` and `b` then leaves `(1 - a) (1 - b)` of the
 * resting gap.
 *
 * `mouthClose` seals the lips whatever the jaw or another lip expression does.
 * The channel's own target closes the resting gap alone; three keys that follow the
 * product of `mouthClose` and the jaw's flexion close what the jaw leaves open over
 * its whole turn (`layHumanTurnCurves`), with one more for an interval in which they
 * leave more than the closed-mouth tolerance; and combination shapes driven by `mouthClose` and
 * each oral expression (plus jaw flexion where jaw rotation turns a moved lower
 * lip off the seam) keep the lips sealed under mixed speech shapes such as PP.
 *
 * Each corrective stores its shift before the skin turns and the normal that
 * it adds to the targets it corrects, as `prepareHumanJawTargets` stores them.
 *
 * @reference J. P. Lewis, K. Anjyo, T. Rhee, M. Zhang, F. Pighin and Z. Deng,
 *   Practice and Theory of Blendshape Facial Models, Eurographics 2014 STAR,
 *   doi:10.2312/egst.20141042: combination shapes driven by a product.
 * @param input The closure, the direct expressions, the jaw's poses and the
 *   target storer.
 * @param notes Receives the first excessive gap remaining at the last refinement.
 * @returns The expressions with their own partings and the closing, then the correctives.
 */
export function prepareHumanMouthTargets(
  input: IHumanMouthTargetInput,
  notes?: IAutoMovieConstructionDiagnostic[],
): IAutoMovieMeshMorphTarget[] {
  const { seal, positions, partners, shape, jaw }: IHumanMouthTargetInput = input;
  const leastShift: number = leastHumanShift(input.accuracy);
  const rimTolerance: number = (0.75 * HUMAN_MOUTH_CLOSED) / 1000;
  const edges: Set<number> = new Set(seal.edges);
  const moving: IAutoMovieMeshMorphTarget[] = input.face.filter((target) => moves(target, edges));
  const needsPose: boolean = moving.length !== 0 || jaw !== undefined;
  const posed: Float64Array = needsPose ? Float64Array.from(positions) : new Float64Array(0);
  const shift: Float64Array = new Float64Array(positions.length);
  const parting: Float64Array = new Float64Array(3 * seal.vertices.length);
  const rows: Int32Array = new Int32Array(posed.length / 3);
  const marked: Uint32Array = new Uint32Array(rows.length);
  let stamp: number = 0;
  const edgeMask: Uint8Array = new Uint8Array(positions.length / 3);
  for (let i: number = 0; i < seal.edges.length; ++i) edgeMask[seal.edges[i]!] = 1;
  const sealVerts: Int32Array = Int32Array.from(seal.vertices);
  const gatherOwn: [number, number, number] = [0, 0, 0];
  const gatherBack: [number, number, number] = [0, 0, 0];

  /** Add a target's shifts, or those of some of its rows, to the rest skin. */
  function add(
    target: IAutoMovieMeshMorphTarget,
    rows?: readonly number[],
  ): void {
    const idx = target.indices!;
    const pos = target.positions;
    if (rows === undefined) {
      for (let row: number = 0; row < idx.length; ++row) {
        const vOff: number = 3 * idx[row]!;
        const rOff: number = 3 * row;
        posed[vOff] = posed[vOff]! + pos[rOff]!;
        posed[vOff + 1] = posed[vOff + 1]! + pos[rOff + 1]!;
        posed[vOff + 2] = posed[vOff + 2]! + pos[rOff + 2]!;
      }
      return;
    }
    for (let i: number = 0; i < rows.length; ++i) {
      const row: number = rows[i]!;
      const vOff: number = 3 * idx[row]!;
      const rOff: number = 3 * row;
      posed[vOff] = posed[vOff]! + pos[rOff]!;
      posed[vOff + 1] = posed[vOff + 1]! + pos[rOff + 1]!;
      posed[vOff + 2] = posed[vOff + 2]! + pos[rOff + 2]!;
    }
  }
  function reset(
    target: IAutoMovieMeshMorphTarget,
    rows?: readonly number[],
  ): void {
    const idx = target.indices!;
    if (rows === undefined) {
      for (let row: number = 0; row < idx.length; ++row) {
        const vOff: number = 3 * idx[row]!;
        posed[vOff] = positions[vOff]!;
        posed[vOff + 1] = positions[vOff + 1]!;
        posed[vOff + 2] = positions[vOff + 2]!;
      }
      return;
    }
    for (let i: number = 0; i < rows.length; ++i) {
      const vOff: number = 3 * idx[rows[i]!]!;
      posed[vOff] = positions[vOff]!;
      posed[vOff + 1] = positions[vOff + 1]!;
      posed[vOff + 2] = positions[vOff + 2]!;
    }
  }
  /** Put a target's shifts, or a share of them, under the stored ones. */
  function carry(
    target: IAutoMovieMeshMorphTarget,
    weight: number,
    moved: Set<number>,
  ): void {
    const idx = target.indices!;
    const pos = target.positions;
    for (let row: number = 0; row < idx.length; ++row) {
      const rOff: number = 3 * row;
      const x: number = pos[rOff]!;
      const y: number = pos[rOff + 1]!;
      const z: number = pos[rOff + 2]!;
      if (x === 0 && y === 0 && z === 0) continue;
      const v: number = idx[row]!;
      moved.add(v);
      const vOff: number = 3 * v;
      shift[vOff] = shift[vOff]! + weight * x;
      shift[vOff + 1] = shift[vOff + 1]! + weight * y;
      shift[vOff + 2] = shift[vOff + 2]! + weight * z;
    }
  }
  /** Store the gathered shifts less what the corrected targets shade already. */
  function store(
    moved: Set<number>,
    pose: Parameters<IHumanMouthTargetInput["shape"]>[2],
    shaded: readonly (readonly [target: IAutoMovieMeshMorphTarget, weight: number])[],
  ): IStored {
    const list: number[] = [...moved].sort(
      (a: number, b: number): number => a - b,
    );
    const stored: ReturnType<IHumanMouthTargetInput["shape"]> = shape(
      shift,
      list,
      pose,
    );
    for (let i: number = 0; i < list.length; ++i) {
      const vOff: number = 3 * list[i]!;
      shift[vOff] = 0;
      shift[vOff + 1] = 0;
      shift[vOff + 2] = 0;
    }
    if (shaded.length > 0) {
      if (stamp === 0xffffffff) {
        marked.fill(0);
        stamp = 0;
      }
      ++stamp;
      const sIdx = stored.indices!;
      const sNorm = stored.normals!;
      for (let row: number = 0; row < sIdx.length; ++row) {
        const v: number = sIdx[row]!;
        marked[v] = stamp;
        rows[v] = row;
      }
      for (let si: number = 0; si < shaded.length; ++si) {
        const [target, weight] = shaded[si]!;
        const tIdx = target.indices!;
        const tNorm = target.normals!;
        for (let from: number = 0; from < tIdx.length; ++from) {
          const v: number = tIdx[from]!;
          if (marked[v] !== stamp) continue;
          const dst: number = 3 * rows[v]!;
          const src: number = 3 * from;
          sNorm[dst] = sNorm[dst]! - weight * tNorm[src]!;
          sNorm[dst + 1] = sNorm[dst + 1]! - weight * tNorm[src + 1]!;
          sNorm[dst + 2] = sNorm[dst + 2]! - weight * tNorm[src + 2]!;
        }
      }
    }
    return stored;
  }
  /** Take the written parting into the stored shifts. */
  function gather(
    moved: Set<number>,
    turnBack?: (v: number, shift: readonly number[], out: number[]) => void,
  ): void {
    const n: number = sealVerts.length;
    for (let i: number = 0; i < n; ++i) {
      const pOff: number = 3 * i;
      const px: number = parting[pOff]!;
      const py: number = parting[pOff + 1]!;
      const pz: number = parting[pOff + 2]!;
      const v: number = sealVerts[i]!;
      const cutoff: number = edgeMask[v] === 1 ? 1e-9 : leastShift;
      if (AutoMovieGeometryMath.hypot(px, py, pz) <= cutoff) continue;
      moved.add(v);
      const vOff: number = 3 * v;
      if (turnBack !== undefined) {
        gatherOwn[0] = px;
        gatherOwn[1] = py;
        gatherOwn[2] = pz;
        turnBack(v, gatherOwn, gatherBack);
        shift[vOff] = shift[vOff]! + gatherBack[0];
        shift[vOff + 1] = shift[vOff + 1]! + gatherBack[1];
        shift[vOff + 2] = shift[vOff + 2]! + gatherBack[2];
      } else {
        shift[vOff] = shift[vOff]! + px;
        shift[vOff + 1] = shift[vOff + 1]! + py;
        shift[vOff + 2] = shift[vOff + 2]! + pz;
      }
    }
  }

  /** Store the gathered shifts over the skin that stands posed. */
  function storeOver(
    moved: Set<number>,
    shaded: readonly (readonly [target: IAutoMovieMeshMorphTarget, weight: number])[],
  ): IStored {
    for (const v of moved)
      for (let axis: number = 0; axis < 3; ++axis)
        posed[3 * v +
        axis]! += shift[3 * v +
        axis]!;
    const stored: IStored = store(
      moved,
      {
        at: (v, out): void => copy(posed, v, out),
        back: (_, normal, out): void => copy(normal, 0, out),
      },
      shaded,
    );
    for (const v of moved)
      for (let axis: number = 0; axis < 3; ++axis)
        posed[3 * v +
        axis] = positions[3 * v +
        axis]!;
    return stored;
  }

  const observeSubStage = input.onSubStage;
  const tPartStart: number = observeSubStage === undefined ? 0 : performance.now();
  let reusedCount: number = 0;
  let solvedCount: number = 0;
  const across: ReadonlyMap<string, string> | undefined = partners && moving.length > 1
    ? nameAcross(moving, seal, partners, leastShift, rimTolerance, input.gains)
    : undefined;
  const solved: Map<string, IStored | undefined> = new Map();
  /** Reflect what the same work gave for the expressions of the other side, or do it. */
  function once(
    work: string,
    names: readonly string[],
    solve: () => IStored | undefined,
  ): IStored | undefined {
    if (!across?.size) {
      ++solvedCount;
      return solve();
    }
    const key = (list: readonly string[]): string => `${work} ${nameHumanMixture(list)}`;
    const others: string = key(
      names.map((name: string): string => across.get(name) ?? ""),
    );
    const known: IStored | undefined = solved.get(others);
    const reflected: IStored | undefined = known &&
      reflectHumanShape(known, partners!);
    const reused: boolean = Boolean(reflected || (solved.has(others) && !known));
    if (reused) ++reusedCount;
    else ++solvedCount;
    const stored: IStored | undefined = reused
      ? reflected
      : solve();
    solved.set(key(names), stored);
    return stored;
  }

  const face: IAutoMovieMeshMorphTarget[] = [];
  const oral: IAutoMovieMeshMorphTarget[] = [];
  for (const target of input.face) {
    if (moving[oral.length] !== target) {
      face.push(target);
      continue;
    }
    const parted: IStored | undefined = once(
      "part",
      [target.name],
      (): IStored | undefined => {
        const moved: Set<number> = new Set();
        add(target);
        const crosses: boolean = seal.crossing(posed) > leastShift;
        if (crosses) seal.part(posed, parting);
        reset(target);
        if (!crosses) return undefined;
        carry(target, 1, moved);
        gather(moved);
        return store(moved, undefined, []);
      },
    );
    const own: IAutoMovieMeshMorphTarget = parted
      ? { ...target, ...parted }
      : target;
    face.push(own);
    oral.push(own);
  }
  const closing: Set<number> = new Set();
  seal.close(needsPose ? posed : positions, parting);
  gather(closing);
  // Lips that touch at rest leave the channel nothing to close there.
  let sealed: IAutoMovieMeshMorphTarget | undefined;
  if (closing.size > 0) {
    sealed = { name: CLOSE, ...store(closing, undefined, []) };
    face.push(sealed);
  }
  if (!needsPose) return face;

  const tCrossStart: number = observeSubStage === undefined ? 0 : performance.now();
  // Most pairs leave the lips apart, which their edges alone tell.
  const rims: number[][] = oral.length < 2 ? [] : oral.map(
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
      // `mouthClose` seals the lips wholly in the dedicated pass below.
      if (pair[0].name === CLOSE || pair[1].name === CLOSE) continue;
      const names: string[] = pair.map(({ name }): string => name);
      const parted: IStored | undefined = once("cross", names, (): IStored | undefined => {
        add(pair[0], rims[i]);
        add(pair[1], rims[k]);
        const crosses: boolean = seal.crossing(posed) > HUMAN_LIP_CLOSURE.cross;
        reset(pair[0], rims[i]);
        reset(pair[1], rims[k]);
        if (!crosses) return undefined;
        add(pair[0]);
        add(pair[1]);
        const moved: Set<number> = new Set();
        seal.part(posed, parting);
        gather(moved);
        // The shaded surface is the whole mixture.
        const stored: IStored = storeOver(moved, [[pair[0], 1], [pair[1], 1]]);
        reset(pair[0]);
        reset(pair[1]);
        return stored;
      });
      if (parted) correctives.push({
        name: names.join("_"), ...parted, weight: { factors: names.map(weighHumanExpression) },
      });
    }

  const tCloseStart: number = observeSubStage === undefined ? 0 : performance.now();
  // Keep the lips sealed when `mouthClose` is combined with any lip-moving expression.
  if (sealed) add(sealed);
  const baseSeparation: number = seal.separation(posed);
  if (sealed) reset(sealed);
  const sealedPairs: [
    expression: IAutoMovieMeshMorphTarget,
    corrective: IAutoMovieMeshMorphTarget,
  ][] = [];
  for (const target of oral) {
    if (target.name === CLOSE) continue;
    const stored: IStored | undefined = once(
      "close",
      [target.name],
      (): IStored | undefined => {
        if (sealed) add(sealed);
        add(target);
        let made: IStored | undefined;
        if (seal.separation(posed) > baseSeparation + rimTolerance) {
          seal.close(posed, parting);
          const moved: Set<number> = new Set();
          gather(moved);
          made = storeOver(moved, sealed ? [[target, 1], [sealed, 1]] : [[target, 1]]);
        }
        reset(target);
        if (sealed) reset(sealed);
        return made;
      },
    );
    if (stored) {
      const pairCorrective: IAutoMovieMeshMorphTarget = {
        name: `${target.name}_${CLOSE}`,
        ...stored,
        weight: {
          factors: [
            weighHumanExpression(target.name),
            weighHumanExpression(CLOSE),
          ],
        },
      };
      correctives.push(pairCorrective);
      sealedPairs.push([target, pairCorrective]);
    }
  }

  const tJawStart: number = observeSubStage === undefined ? 0 : performance.now();
  if (jaw) {
    const { corrective, full, limit }: NonNullable<IHumanMouthTargetInput["jaw"]> = jaw;
    const rimSubset: Int32Array = Int32Array.from(
      [...edges].sort((a: number, b: number): number => a - b),
    );
    const closureSubset: Int32Array = Int32Array.from(
      [...new Set([...edges, ...seal.vertices])].sort(
        (a: number, b: number): number => a - b,
      ),
    );
    const reach: number = Math.max(full, limit);
    const steps: { target: IAutoMovieMeshMorphTarget; weigh: (
      flexion: number,
    ) => number
    }[] = [];

    // Only these two vertex sets remain fixed across poses. Dynamic normal
    // fans keep the original targets and are resolved by ensure and at.
    const prepare = (subset: Int32Array) => jaw.pose.prepare?.(subset) ??
      ((flexion: number, targets: readonly IWeighed[]): ReturnType<typeof jaw.pose> =>
        jaw.pose(flexion, targets, subset));
    const rimPose = prepare(rimSubset);
    const closurePose = prepare(closureSubset);

    /** What `mouthClose` and the jaw drive at a flexion. */
    const held = (flexion: number): IWeighed[] => [
      [corrective, flexion / full],
      ...(sealed ? [[sealed, 1] as const] : []),
      ...steps
        .map(({ target, weigh }): IWeighed => [target, weigh(flexion)])
        .filter(([, weight]): boolean => weight !== 0),
    ];
    /** Close the lips at a flexion over what already drives them, in place of the shape `instead`. */
    const settle = (
      flexion: number,
      active: readonly IWeighed[],
      instead?: IAutoMovieMeshMorphTarget,
    ): { separation: number; stored?: ReturnType<typeof store> } => {
      const { skin, turnBack, ensure, at }: ReturnType<typeof jaw.pose> = closurePose(flexion, active);
      const moved: Set<number> = new Set();
      seal.close(skin, parting);
      gather(moved, turnBack);
      seal.vertices.forEach((v: number, i: number): void => {
        for (let axis: number = 0; axis < 3; ++axis)
          skin[3 * v + axis]! += parting[3 * i + axis]!;
      });
      const separation: number = seal.separation(skin);
      if (instead) carry(instead, -1, moved);
      if (moved.size === 0) return { separation };
      ensure?.(moved);
      return {
        separation,
        stored: store(
          moved,
          { at: at ?? ((v, out): void => copy(skin, v, out)), back: turnBack },
          instead ? [...active, [instead, 1]] : active,
        ),
      };
    };
    const left: Map<number, number> = new Map([[0, baseSeparation]]);
    const step = (
      flexion: number,
      curve: IAutoMovieDrivenCurve,
      active: readonly IWeighed[],
      instead?: IAutoMovieMeshMorphTarget,
    ): void => {
      const { separation, stored } = settle(flexion, active, instead);
      left.set(flexion, separation);
      if (!stored) return;
      const target: IAutoMovieMeshMorphTarget = {
        name: `${CLOSE}_jaw_${steps.length + 1}`,
        ...stored,
        weight: {
          factors: [weighHumanExpression(CLOSE), { coordinate: JAW, curve }],
        },
      };
      steps.push({
        target,
        weigh: AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(
          curve,
        ),
      });
      correctives.push(target);
    };
    const angles: number[] = [reach / 3, (2 * reach) / 3, reach];
    layHumanTurnCurves(angles).forEach(
      (curve: IAutoMovieDrivenCurve, n: number): void =>
        step(angles[n]!, curve, [[corrective, angles[n]! / full]], sealed),
    );

    // Skin that both bones carry leaves the turn of the jaw. Where that opens
    // the lips between two angles, a shape for this interval alone closes them.
    let reported = false;
    const refine = (from: number, to: number, depth: number, checkSides = true): void => {
      const middle: number = (from + to) / 2;
      const weights: IWeighed[] = held(middle);
      const { skin }: ReturnType<typeof jaw.pose> = rimPose(middle, weights);
      const floor: number = Math.max(left.get(from)!, left.get(to)!);
      const separation = seal.separation(skin);
      if (separation <= floor + rimTolerance) {
        if (input.onUnresolvedClosure || (checkSides && depth < 3)) left.set(middle, separation);
        // The two quarter points can open even with a closed centre.
        // Use that centre as their shared endpoint. A child that also
        // passes need not initiate another pair of probes.
        if (checkSides && depth < 3) {
          refine(from, middle, depth + 1, false);
          refine(middle, to, depth + 1, false);
        }
        return;
      }
      step(
        middle,
        {
          points: [
            { source: from, output: 0 },
            { source: middle, output: 1 },
            { source: to, output: 0 },
          ],
        },
        weights,
      );
      if (depth < 3) {
        refine(from, middle, depth + 1);
        refine(middle, to, depth + 1);
      } else if (notes && !reported) {
        const remaining = left.get(middle)!;
        if (remaining > floor + rimTolerance) {
          notes.push({
            node: "jaw",
            contract: "the lips meet when the mouth closes during jaw flexion",
            detail: `At ${middle} degrees of jaw flexion, the final correction leaves a gap of ${1000 * remaining} mm against a limit of ${1000 * (floor + rimTolerance)} mm.`,
          });
          reported = true;
        }
      }
    };
    angles.forEach((angle: number, n: number): void =>
      refine(angles[n - 1] ?? 0, angle, 0),
    );
    // A pose callback supplies samples only. Dual-quaternion rotation,
    // moving rim correspondences and active folds need not interpolate
    // their separations linearly between consecutive samples.
    if (edges.size && reach > 0)
      input.onUnresolvedClosure?.([...left.keys()].sort((a, b) => a - b), rimTolerance);

    // When `mouthClose` seals a lip expression at rest, jaw flexion turns the
    // lower-lip portion of that expression with the mandible. Add 3-factor
    // keys where that turn opens the rim past `rimTolerance`.
    const separationOf = (active: readonly IWeighed[]): number =>
      seal.separation(rimPose(full, active).skin);
    const probeFloor: number = sealedPairs.length === 0
      ? 0
      : separationOf(held(full));
    const halves: number[] = [reach / 2, reach];
    let curves: IAutoMovieDrivenCurve[] | undefined;
    for (const [expression, pairCorrective] of sealedPairs) {
      const mixed: readonly IWeighed[] = [
        [expression, 1],
        [pairCorrective, 1],
      ];
      let turned: boolean | undefined;
      /** Whether the jaw turns this lip off the seam. */
      const opens = (): boolean => {
        turned ??=
          separationOf([...held(full), ...mixed]) > probeFloor + rimTolerance;
        return turned;
      };
      halves.forEach((flexion: number, n: number): void => {
        const stored: IStored | undefined = once(`jaw ${n}`, [expression.name], (): IStored | undefined =>
          opens() ? settle(flexion, [...held(flexion), ...mixed]).stored : undefined);
        if (stored) {
          curves ??= layHumanTurnCurves(halves);
          correctives.push({
            name: `${expression.name}_${CLOSE}_jaw_${n + 1}`,
            ...stored,
            weight: {
              factors: [
                weighHumanExpression(expression.name),
                weighHumanExpression(CLOSE),
                { coordinate: JAW, curve: curves[n]! },
              ],
            },
          });
        }
      });
    }
  }
  if (observeSubStage !== undefined) {
    const tEnd: number = performance.now();
    observeSubStage({
      stage: "faceUnits",
      subStage: "mouthTargets.detail",
      milliseconds: tEnd - tPartStart,
      counts: {
        acrossCount: across?.size ?? 0,
        oralCount: oral.length,
        reusedCount,
        solvedCount,
        partMs: Math.round(tCrossStart - tPartStart),
        crossMs: Math.round(tCloseStart - tCrossStart),
        closeMs: Math.round(tJawStart - tCloseStart),
        jawMs: Math.round(tEnd - tJawStart),
      },
    });
  }
  return [...face, ...correctives];
}

/** The channel that seals the lips. */
const CLOSE: string = "mouthClose";

const JAW: IAutoMovieShapeWeight.IFactor["coordinate"] = {
  of: "jaw",
  axis: "flexion",
};

type IWeighed = readonly [target: IAutoMovieMeshMorphTarget, weight: number];

/** The rows of a stored shape. */
type IStored = Pick<IAutoMovieMeshMorphTarget, "indices" | "positions" | "normals">;

/**
 * The name that each expression has on the other side: its partner's, or its own when it is its own
 * reflection. An expression is left out where lips or shifts of the sides differ.
 *
 * The lips decide what is solved here, so along their edges the shifts agree to a hundredth of the
 * gap that closed lips may keep.
 */
function nameAcross(
  face: readonly IAutoMovieMeshMorphTarget[],
  { vertices, edges }: IHumanMouthTargetInput["seal"],
  partners: Int32Array,
  least: number,
  gap: number,
  gains: IHumanMouthTargetInput["gains"],
): Map<string, string> {
  const names: Map<string, string> = new Map();
  for (const list of [vertices, edges]) {
    const known: ReadonlySet<number> = new Set(list);
    if (!list.every((v: number): boolean => known.has(partners[v]!)))
      return names;
  }
  const rim: ReadonlySet<number> = new Set(edges);
  const byName: ReadonlyMap<string, IAutoMovieMeshMorphTarget> = new Map(
    face.map((target): [string, IAutoMovieMeshMorphTarget] => [
      target.name,
      target,
    ]),
  );
  const atEdges = (
    { indices, positions }: IAutoMovieMeshMorphTarget,
  ): Pick<IStored, "indices" | "positions"> => {
    const rows: number[] = [...indices!.keys()].filter((row: number): boolean =>
      rim.has(indices![row]!),
    );
    return {
      indices: rows.map((row: number): number => indices![row]!),
      positions: rows.flatMap((row: number): number[] =>
        [0, 1, 2].map((axis: number): number => positions[3 * row + axis]!),
      ),
    };
  };
  for (const target of face) {
    const name: string = nameHumanAcross(target.name);
    const other: IAutoMovieMeshMorphTarget | undefined = byName.get(name);
    if (other && readHumanGain(gains, name) === readHumanGain(gains, target.name) &&
      matchHumanShapes(target, other, partners, least) &&
      matchHumanShapes(atEdges(target), atEdges(other), partners, gap / 200)) names.set(target.name, name);
  }
  return names;
}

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
