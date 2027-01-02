import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IMadeRig } from "../../rig-reading/IMadeRig";
import type { IPartModelQueries } from "./IPartModelQueries";
import { openPartQuery } from "./openPartQuery";

/** Share the animation or physical rig across replacement drawings, finishes, seam edits, and (for pure geometric rigs) mass edits. */
export function registerPartRig(
  registry: IAutoMovieCompilerRegistry,
): IPartModelQueries["rig"] {
  const make = openPartQuery<IInput, IMadeRig, AutoMovieStagingFindingKind, IMadeRig>(registry, () => ({
    name: "partModel.rig",
    frozen: true,
    settled: true,
    // Pure geometric animation rigs (`compiled.deferredMass !== undefined` with empty `fills`)
    // depend only on frames, joints, solids, sites, controls, and stated rig tables — never on
    // mass, moment, or fill tables. Standalone physical rig callers with weighed tables still
    // key on `masses`, `moments`, and `fills`.
    key: ({ compiled, fills }) => {
      const {
        id, joints, jointHomes, solids, contacts, masses, moments, fixedParts,
        features, substances, statedRig, bands, sites, forms, controls, model,
      } = compiled;
      const { affordances, spans, stems, yields, frictions, drag, contact, restitution } = model;
      const omitMass: boolean = compiled.deferredMass !== undefined && fills.length === 0;
      const base = {
        id, joints, jointHomes, solids, contacts, fixedParts,
        features, substances, statedRig, bands, sites, forms, controls,
        unweighed: compiled.unknownMass ?? compiled.unweighed,
        affordances, spans, stems, yields, frictions, drag, contact, restitution,
      };
      return omitMass
        ? { ...base, omitMass: true as const }
        : { ...base, masses, moments, fills };
    },
    execute: (_context, { input: { compiled, fills } }) =>
      AutoMovieKinematicsRigMaking.partModel(compiled, { fills }),
  }));
  return (context, compiled, fills = []) => make(context, { input: { compiled, fills } });
}

interface IInput {
  readonly compiled: IAutoMovieGeometryPartCompiled;
  readonly fills: IAutoMovieModelProducts["fills"];
}
