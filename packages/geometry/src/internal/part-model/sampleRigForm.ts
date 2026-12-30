import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartLeaf,
  IAutoMoviePhysicalShape,
  IAutoMovieRigForm,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { mirrorPartSolids } from "./mirrorPartSolids";
import { setOwnProperty } from "./setOwnProperty";

/** Generate the posed solids once. Only a mass reader needs the pieces' moments. */
export function sampleRigForm(
  form: IAutoMovieRigForm,
  value: number,
  buildForms: typeof modelForms = modelForms,
): {
  readonly success: boolean;
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly solids: readonly IAutoMoviePhysicalShape[];
  readonly pieces: readonly IModelForm[];
} {
  const { rows } = form;
  const count: number = rows.length;
  let shape: IAutoMoviePartLeaf.Shape;
  if (count === 0) {
    return {
      success: true,
      errors: [],
      warnings: [],
      solids: [],
      pieces: [],
    };
  }
  if (count === 1 || value <= rows[0]!.at) {
    shape = rows[0]!.shape;
  } else if (value >= rows[count - 1]!.at) {
    shape = rows[count - 1]!.shape;
  } else {
    let lo: number = 0;
    let hi: number = count - 1;
    while (lo + 1 < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (rows[mid]!.at <= value) lo = mid;
      else hi = mid;
    }
    const a = rows[lo]!;
    const b = rows[lo + 1]!;
    const span: number = b.at - a.at;
    // Opposite endpoints can overflow their difference even when the fraction fits.
    const u: number = span === Infinity
      ? (value / 2 - a.at / 2) / (b.at / 2 - a.at / 2)
      : span > 0 ? (value - a.at) / span : 0;
    shape = u <= 0 ? a.shape : u >= 1 ? b.shape : interpolateValue(a.shape, b.shape, u);
  }

  const built = buildForms({ shape, physical: true });
  const errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] =
    built.success ? [] : built.errors;
  const warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] =
    built.warnings ?? [];
  const pieces: readonly IModelForm[] = built.value ?? [];
  const composeLink = prepareCompose(form.transform);
  const solids: IAutoMoviePhysicalShape[] = [];
  for (let i: number = 0; i < pieces.length; ++i) {
    const piece: IModelForm = pieces[i]!;
    const solidId: string =
      pieces.length === 1 ? form.solidId : JSON.stringify([form.solidId, i]);
    if (piece.solid) {
      const localSolid: IAutoMoviePhysicalShape = {
        ...piece.solid,
        id: solidId,
        material: form.material,
        transform: {
          position: piece.frame.translation,
          rotation: piece.frame.rotation,
        },
      };
      const oriented: readonly IAutoMoviePhysicalShape[] =
        form.mirror !== undefined
          ? mirrorPartSolids([localSolid], form.mirror, piece.cell)
          : [localSolid];
      for (const s of oriented) {
        solids.push({
          ...s,
          transform: composeLink(s.transform),
        });
      }
    }
  }
  return { success: built.success, errors, warnings, solids, pieces };
}

function interpolateNumber(a: number, b: number, u: number): number {
  const delta: number = b - a;
  // A convex combination stays in range even if the endpoint difference overflows.
  return Math.abs(delta) === Infinity ? (1 - u) * a + u * b : a + delta * u;
}

function interpolateValue<T>(a: T, b: T, u: number): T {
  if (typeof a === "number" && typeof b === "number") {
    return interpolateNumber(a, b, u) as T;
  }
  if (Object.is(a, b) || a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return a;
  }
  if (a instanceof Float64Array && b instanceof Float64Array && a.length === b.length) {
    const out = new Float64Array(a.length);
    for (let i: number = 0; i < a.length; ++i) {
      out[i] = interpolateNumber(a[i]!, b[i]!, u);
    }
    return out as T;
  }
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    const out: unknown[] = new Array(a.length);
    for (let i: number = 0; i < a.length; ++i) {
      out[i] = interpolateValue(a[i], b[i], u);
    }
    return out as T;
  }
  const recA = a as Record<string, unknown>;
  const recB = b as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(recA)) {
    const valA = recA[key];
    setOwnProperty(out, key, Object.hasOwn(recB, key) ? interpolateValue(valA, recB[key], u) : valA);
  }
  return out as T;
}
