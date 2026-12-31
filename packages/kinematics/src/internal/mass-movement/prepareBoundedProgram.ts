import { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IBoundedValues } from "./IBoundedValues";
import type { IMassCscPlan } from "./IMassCscPlan";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { isScalarNormalContact } from "./isScalarNormalContact";
import { prepareMassCsc } from "./prepareMassCsc";
import { writeBoundedSystem } from "./writeBoundedSystem";

/**
 * Prepare each ordered contact layout once per reader and objective.
 * A directional search can outlive the next search, so each owns its values.
 */
export function prepareBoundedProgram(diag01: number): (
  question: Question,
  about: IAutoMovieVector3,
  length: number,
  farthest: number | null,
) => IProgram | null {
  const patterns: Map<string, IPattern> = new Map();
  return (question, about, length, farthest): IProgram | null => {
    const key: string = topology(question, farthest);
    const known: IPattern | undefined = patterns.get(key);
    if (known) {
      const value: number[] = new Array<number>(known.slots.length);
      const system: IBoundedValues | null = writeBoundedSystem(
        question,
        about,
        length,
        farthest,
        value,
        known.slots,
      );
      return system && {
        ...known,
        system,
        matrix: { ...known.matrix, value },
        linear: new Array<number>(system.columns).fill(0),
      };
    }

    const system: IBoundedSystem | null = buildBoundedSystem(
      question,
      about,
      length,
      farthest,
    );
    if (!system) return null;
    const { slots, matrix }: IMassCscPlan = prepareMassCsc(
      system.rows,
      system.columns,
      system.entryRows,
      system.entryCols,
      system.entryVals,
      system.entryCount,
    );
    const hessian: AutoMovieGeometrySparseQuadratic.IMatrix = buildDiagonalHessian(
      system.columns,
      diag01,
    );
    const prepared: AutoMovieGeometrySparseQuadratic.IPrepared = AutoMovieGeometrySparseQuadratic.prepare({
      hessian,
      constraints: matrix,
    });
    const pattern: IPattern = { slots, matrix, hessian, prepared };
    patterns.set(key, pattern);
    return {
      ...pattern,
      system,
      linear: new Array<number>(system.columns).fill(0),
    };
  };
}

type Question = Pick<IBearingQuestion, "contacts" | "force" | "twist">;

interface IPattern {
  readonly slots: Int32Array;
  readonly matrix: AutoMovieGeometrySparseQuadratic.IMatrix;
  readonly hessian: AutoMovieGeometrySparseQuadratic.IMatrix;
  readonly prepared: AutoMovieGeometrySparseQuadratic.IPrepared;
}

interface IProgram extends IPattern {
  readonly system: IBoundedValues;
  readonly linear: number[];
}

/** Branches that change the columns or ordered rows emitted by stateContactRows. */
function topology({ contacts }: Question, farthest: number | null): string {
  let key: string = farthest === null
    ? "fixed"
    : farthest < Infinity
      ? "box"
      : "free";
  for (const contact of contacts) {
    const { normal, corners, friction, pull, most, force, passes, slides, share } = contact;
    key += "/" + corners.length;
    if (normal) {
      key += isScalarNormalContact(contact) ? "s" : "v";
      if (most !== null) key += "m";
      if (force !== null) key += "f";
      if (passes && (passes.least > -Infinity ||
        passes.most < Infinity))
        key += "p";
      if (pull !== Infinity) {
        key += pull ? "h" : "n";
        key +=
          slides ? "l" : friction === Infinity ? "u" : friction ? "c" : "t";
      }
    }
    if (share !== null) key += "a";
  }
  return key;
}

function buildDiagonalHessian(
  count: number,
  diag01: number,
): AutoMovieGeometrySparseQuadratic.IMatrix {
  const start: number[] = new Array<number>(count + 1);
  const index: number[] = new Array<number>(count);
  const value: number[] = new Array<number>(count);
  for (let col: number = 0; col < count; ++col) {
    start[col] = col;
    index[col] = col;
    value[col] = col < 2 ? diag01 : 0;
  }
  start[count] = count;
  return { rows: count, columns: count, start, index, value };
}
