import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelForms } from "../model-form/modelForms";
import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { combineMassProperties } from "../physical-mass-properties/combineMassProperties";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion/multiply";
import { sampleRigForm } from "./sampleRigForm";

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
  readonly solids: readonly IAutoMoviePhysicalShape[];
  readonly volume: number;
  readonly mass: number | null;
  readonly massPart: IAutoMovieCombinePhysicalMassProperties.IPart | null;
} {
  const { success, errors, warnings, solids, pieces } = sampleRigForm(form, value, buildForms);
  if (form.rows.length === 0)
    return { success, errors, warnings, solids, volume: 0, mass: form.restMass, massPart: null };
  let totalVolume = 0;
  for (const piece of pieces)
    if (piece.volume > 0) totalVolume += piece.volume;
  const mass = form.restMass === null || form.restMass === 0 || form.mass === "kept"
    ? form.restMass
    : form.restVolume > 0 ? form.restMass * (totalVolume / form.restVolume) : 0;
  if (mass === null || mass <= 0 || totalVolume <= 0)
    return { success, errors, warnings, solids, volume: totalVolume, mass, massPart: null };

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

  const parts: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
  for (const piece of pieces) {
    if (piece.volume <= 0) continue;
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
    const share = mass * (piece.volume / totalVolume);
    parts.push({
      mass: share,
      centerOfMass: pointLink(mirroredCom),
      inertia: { x: piece.unit.x * share, y: piece.unit.y * share, z: piece.unit.z * share },
      inertiaRotation: multiply(form.transform.rotation, mirroredInertiaRot),
    });
  }
  const massPart = parts.length === 1 ? parts[0]! : combineMassProperties(parts);

  return {
    success,
    errors,
    warnings,
    solids,
    volume: totalVolume,
    mass,
    massPart,
  };
}
