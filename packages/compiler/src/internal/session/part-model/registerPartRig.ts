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

/** Share the physical rig across replacement drawings, finishes and seam edits. */
export function registerPartRig(
  registry: IAutoMovieCompilerRegistry,
): IPartModelQueries["rig"] {
  const make = openPartQuery<IInput, IMadeRig, AutoMovieStagingFindingKind, IMadeRig>(registry, () => ({
    name: "partModel.rig",
    frozen: true,
    settled: true,
    // Kinematics reads these tables of the finished model. Supplying fills even
    // when empty keeps the drawing and its outputs out of the rig calculation.
    key: ({ compiled, fills }) => {
      const {
        id, joints, jointHomes, solids, contacts, masses, moments, fixedParts,
        features, substances, statedRig, bands, sites, forms, controls, model,
      } = compiled;
      const { affordances, spans, stems, yields, frictions, drag, contact, restitution } = model;
      return {
        id, joints, jointHomes, solids, contacts, masses, moments, fixedParts,
        features, substances, statedRig, bands, sites, forms, controls, fills,
        unweighed: compiled.unknownMass ?? compiled.unweighed,
        affordances, spans, stems, yields, frictions, drag, contact, restitution,
      };
    },
    execute: (_context, { input: { compiled, fills } }) =>
      AutoMovieKinematicsRigMaking.partModel(compiled, { fills }),
  }));
  return (context, compiled, fills) => make(context, { input: { compiled, fills } });
}

interface IInput {
  readonly compiled: IAutoMovieGeometryPartCompiled;
  readonly fills: IAutoMovieModelProducts["fills"];
}
