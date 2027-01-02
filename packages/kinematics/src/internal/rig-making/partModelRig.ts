import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import { modelRig } from "./modelRig";

/**
 * Make the rig of a compiled part model from the same products as that of any other model, with
 * its declared rolling bands. The coordinates of the rig have the numbers that the declaration
 * gives them.
 */
export function partModelRig(
  compiled: IAutoMovieGeometryPartCompiled,
  extra?: {
    readonly fills?: IAutoMovieModelProducts["fills"];
    readonly omitMass?: boolean;
  },
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  // A home shifts only finite ranges. Share the other joints and axes,
  // even if a late joint is the first to need a different interval.
  let shifted: IAutoMovieModelProducts.IJoint[] | undefined;
  for (let i = 0; i < compiled.joints.length; ++i) {
    const joint = compiled.joints[i]!;
    const home: number = Object.hasOwn(compiled.jointHomes, joint.id)
      ? compiled.jointHomes[joint.id] ?? 0 : 0;
    if (home === 0) continue;
    let axes: IAutoMovieModelProducts.IAxis[] | undefined;
    for (let j = 0; j < joint.axes.length; ++j) {
      const axis = joint.axes[j]!;
      if (axis.range === null) continue;
      axes ??= joint.axes.slice();
      axes[j] = { ...axis, range: [axis.range[0] - home, axis.range[1] - home] };
    }
    if (axes) {
      shifted ??= compiled.joints.slice();
      shifted[i] = { ...joint, axes };
    }
  }
  const omitMass: boolean = true;
  const fills: IAutoMovieModelProducts["fills"] = extra?.fills ?? [];
  const made = modelRig({
    id: compiled.id,
    joints: shifted ?? compiled.joints,
    solids: compiled.solids,
    affordances: compiled.model.affordances,
    contacts: compiled.contacts,
    masses: compiled.masses,
    moments: compiled.moments,
    // Drawings and known weightless colliders contribute no mass. Only
    // physical parts of unknown weight make their link's mass unknown.
    unweighed: compiled.unknownMass ?? compiled.unweighed,
    fills,
    fixedParts: compiled.fixedParts,
    features: compiled.features,
    lines: compiled.model.spans,
    beams: compiled.model.stems,
    yields: compiled.model.yields,
    substances: compiled.substances,
    frictions: compiled.model.frictions,
    entity: null,
    drag: compiled.model.drag,
    outcome: compiled.model.contact,
    restitution: compiled.model.restitution,
    statedRig: compiled.statedRig,
    homes: compiled.jointHomes,
    bands: compiled.bands,
    partSites: compiled.sites,
    ...(compiled.forms && { forms: compiled.forms }),
    ...(omitMass && { omitMass: true }),
  });
  let controls: Record<string, { readonly target: string; readonly axisId?: string }> | undefined;
  for (const name in compiled.controls) {
    if (!Object.hasOwn(compiled.controls, name)) continue;
    const { target, axisId } = compiled.controls[name]!;
    const control = axisId === undefined ? { target } : { target, axisId };
    controls ??= {};
    if (name === "__proto__")
      Object.defineProperty(controls, name, { value: control, enumerable: true, writable: true, configurable: true });
    else controls[name] = control;
  }
  const value = controls === undefined ? made.value : { ...made.value, controls };
  return controls === undefined ? made : { ...made, value };
}
