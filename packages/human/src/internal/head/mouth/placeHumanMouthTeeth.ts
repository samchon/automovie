import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanDentition,
  IAutoMovieHumanMouthPrior,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import { humanMouthArch } from "../mouth-arch/humanMouthArch";
import { humanMouthArchPlace } from "../mouth-arch/humanMouthArchPlace";
import { humanBiteClearance } from "../mouth-construction/humanBiteClearance";
import { humanToothLabialProfile } from "../mouth-construction/humanToothLabialProfile";
import type { IHumanDentition } from "../mouth-prior/IHumanDentition";
import { resolveHumanDentition } from "../mouth-prior/resolveHumanDentition";

export interface IHumanPlacedDentition {
  readonly dentition: IHumanDentition;
  readonly cant: number;
  readonly edge: [number, number];
  readonly teeth: IAutoMovieHumanToothPlacement[];
  readonly drop: number;
  readonly profile: readonly (readonly [number, number])[];
  readonly start: number;
}

/**
 * Resolve a person's dentition and place both dental arches behind the closed
 * lips with occlusal cant and bite clearance, shared by full mouth construction
 * and the fast jaw-joint query.
 */
export function placeHumanMouthTeeth(
  inputs: {
    readonly dentition?: IAutoMovieHumanDentition;
    readonly sex: number;
    readonly accuracy: number;
    readonly stomion: number;
    readonly labrale: number;
    readonly upper: number;
  },
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanPlacedDentition {
  const dentition: IHumanDentition = resolveHumanDentition(
    inputs.dentition,
    inputs.sex,
    notes,
  );
  const cant: number = AutoMovieGeometryMath.tan(
    (dentition.occlusalCant * Math.PI) / 180,
  );
  const labial: number = inputs.labrale - dentition.upperLipThickness;
  const tip: number = inputs.stomion - dentition.incisorDisplay;

  // One arch carries both sides, so it is as long as the mean of their crowns.
  const usual: IAutoMovieHumanMouthPrior.ITooth[] = dentition.upper.right.map(
    ({ name, kind, ...own }, i): IAutoMovieHumanMouthPrior.ITooth => {
      const other: IAutoMovieHumanMouthPrior.ITooth = dentition.upper.left[i]!;
      return {
        name,
        kind,
        width: (own.width + other.width) / 2,
        depth: (own.depth + other.depth) / 2,
        height: (own.height + other.height) / 2,
        neck: (own.neck + other.neck) / 2,
      };
    },
  );

  // The arch runs through the crowns' contacts, and the occlusal plane through
  // the upper central incisors' edges. Placed with the arch's front at zero and
  // the plane through their own edge, they give their edge's and face's places
  // on it; the face at the labrale's height fixes the arch's front.
  const upperArch: IHumanMouthArch.IArch = humanMouthArch(
    usual,
    dentition.intermolarWidth,
    inputs.accuracy,
  );
  function central(at: number): IAutoMovieHumanToothPlacement {
    return humanMouthArchPlace(
      { right: usual.slice(0, 1), left: [] },
      upperArch,
      0,
      0,
      [at, tip],
      cant,
      0,
      "upper",
      inputs.accuracy,
    )[0]!;
  }
  const probe: IAutoMovieHumanToothPlacement = central(0);
  const offset: number = probe.neck[0] + probe.axis[0] * probe.crown.height;
  const profile: [number, number][] = humanToothLabialProfile(central(offset));
  const height: number = Math.max(
    profile.at(-1)![1],
    Math.min(profile[0]![1], inputs.stomion + inputs.upper),
  );
  let k: number = 0;
  while (k + 2 < profile.length && profile[k + 1]![1] > height) ++k;
  const [x0, y0]: [number, number] = profile[k]!;
  const [x1, y1]: [number, number] = profile[k + 1]!;
  const start: number =
    labial - (x0 + ((x1 - x0) * (height - y0)) / (y1 - y0));
  const edge: [number, number] = [start + offset, tip];
  const teeth: IAutoMovieHumanToothPlacement[] = [
    ...humanMouthArchPlace(
      dentition.upper,
      upperArch,
      0,
      start,
      edge,
      cant,
      0,
      "upper",
      inputs.accuracy,
      notes,
    ),
    ...humanMouthArchPlace(
      dentition.lower,
      upperArch,
      dentition.overjet,
      start,
      edge,
      cant,
      dentition.overbite,
      "lower",
      inputs.accuracy,
      notes,
    ),
  ];

  const drop: number = humanBiteClearance(teeth);
  for (const tooth of teeth) if (tooth.jaw === "lower") tooth.neck[1] -= drop;
  return { dentition, cant, edge, teeth, drop, profile, start };
}
