import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartLeaf,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigForm,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { combineMassProperties } from "../physical-mass-properties/combineMassProperties";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion/multiply";
import { mirrorPartSolids } from "./mirrorPartSolids";

/**
 * Evaluate a changing {@link IAutoMovieRigForm} at a single control value,
 * returning its interpolated physical solids, volume, and mass properties in
 * the owning link's frame.
 *
 * Clamps beyond the first and last rows and interpolates linearly between
 * adjacent rows. Called lazily only for control values actually queried.
 */
export function evaluateRigForm(
  form: IAutoMovieRigForm,
  value: number,
  buildForms: typeof modelForms = modelForms,
): {
  readonly success: boolean;
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly solids: readonly IAutoMovieRigSolid[];
  readonly volume: number;
  readonly mass: number | null;
  readonly massPart: IAutoMovieCombinePhysicalMassProperties.IPart | null;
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
      volume: 0,
      mass: form.restMass,
      massPart: null,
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
      const mid: number = (lo + hi) >> 1;
      if (rows[mid]!.at <= value) lo = mid;
      else hi = mid;
    }
    const a = rows[lo]!;
    const b = rows[lo + 1]!;
    const span: number = b.at - a.at;
    const u: number = span > 0 ? (value - a.at) / span : 0;
    shape = u <= 0 ? a.shape : u >= 1 ? b.shape : interpolateValue(a.shape, b.shape, u);
  }

  const built = buildForms({ shape, physical: true });
  const errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] =
    built.success ? [] : built.errors;
  const warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] =
    built.warnings ?? [];
  const pieces: readonly IModelForm[] = built.value ?? [];
  const composeLink = prepareCompose(form.transform);
  const pointLink = preparePoint(form.transform);
  const mirrorPlane =
    form.mirror !== undefined
      ? {
          point: { x: 0, y: 0, z: 0 },
          normal: {
            x: form.mirror === "x" ? 1 : 0,
            y: form.mirror === "y" ? 1 : 0,
            z: form.mirror === "z" ? 1 : 0,
          },
        }
      : null;

  const solids: IAutoMoviePhysicalShape[] = [];
  const massInputs: {
    readonly unit: IAutoMovieVector3;
    readonly volume: number;
    readonly localCom: IAutoMovieVector3;
    readonly localInertiaRotation: IAutoMovieCombinePhysicalMassProperties.IPart["inertiaRotation"];
  }[] = [];
  let totalVolume: number = 0;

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
    if (piece.volume > 0) {
      totalVolume += piece.volume;
      const pieceCom: IAutoMovieVector3 = preparePoint({
        position: piece.frame.translation,
        rotation: piece.frame.rotation,
      })(piece.centroid);
      const mirroredCom: IAutoMovieVector3 =
        form.mirror === "x"
          ? { x: -pieceCom.x, y: pieceCom.y, z: pieceCom.z }
          : form.mirror === "y"
            ? { x: pieceCom.x, y: -pieceCom.y, z: pieceCom.z }
            : form.mirror === "z"
              ? { x: pieceCom.x, y: pieceCom.y, z: -pieceCom.z }
              : pieceCom;
      const rawInertiaRot: IAutoMovieQuaternion = multiply(
        piece.frame.rotation,
        piece.inertiaRotation,
      );
      const mirroredInertiaRot: IAutoMovieQuaternion =
        mirrorPlane !== null && form.mirror !== undefined
          ? mirrorFrame(
              {
                translation: { x: 0, y: 0, z: 0 },
                rotation: rawInertiaRot,
                scale: { x: 1, y: 1, z: 1 },
              },
              mirrorPlane,
              form.mirror,
            ).rotation
          : rawInertiaRot;
      massInputs.push({
        unit: piece.unit,
        volume: piece.volume,
        localCom: pointLink(mirroredCom),
        localInertiaRotation: multiply(
          form.transform.rotation,
          mirroredInertiaRot,
        ),
      });
    }
  }

  let mass: number | null;
  if (form.restMass === null) {
    mass = null;
  } else if (form.mass === "kept") {
    mass = form.restMass;
  } else {
    mass = form.restVolume > 0 ? form.restMass * (totalVolume / form.restVolume) : 0;
  }

  let massPart: IAutoMovieCombinePhysicalMassProperties.IPart | null = null;
  if (mass !== null && mass > 0 && totalVolume > 0 && massInputs.length > 0) {
    const parts: IAutoMovieCombinePhysicalMassProperties.IPart[] = massInputs.map(
      (entry) => {
        const pieceMass: number = mass * (entry.volume / totalVolume);
        return {
          mass: pieceMass,
          centerOfMass: entry.localCom,
          inertia: {
            x: entry.unit.x * pieceMass,
            y: entry.unit.y * pieceMass,
            z: entry.unit.z * pieceMass,
          },
          inertiaRotation: entry.localInertiaRotation,
        };
      },
    );
    massPart = parts.length === 1 ? parts[0]! : combineMassProperties(parts);
  }

  return {
    success: built.success,
    errors,
    warnings,
    solids,
    volume: totalVolume,
    mass,
    massPart,
  };
}

function interpolateValue<T>(a: T, b: T, u: number): T {
  if (typeof a === "number" && typeof b === "number") {
    return (a + (b - a) * u) as T;
  }
  if (a === b || a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return a;
  }
  if (a instanceof Float64Array && b instanceof Float64Array && a.length === b.length) {
    const out = new Float64Array(a.length);
    for (let i: number = 0; i < a.length; ++i) {
      out[i] = a[i]! + (b[i]! - a[i]!) * u;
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
    out[key] = Object.hasOwn(recB, key) ? interpolateValue(valA, recB[key], u) : valA;
  }
  return out as T;
}
