import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import { EQUID_JOINTS } from "../equid-body/EQUID_JOINTS";
import { HORSE_COLORS } from "../quadruped-anatomy/HORSE_COLORS";
import { QUADRUPED_MATERIALS } from "../quadruped-anatomy/QUADRUPED_MATERIALS";
import { QUADRUPED_PAIRS } from "../quadruped-anatomy/QUADRUPED_PAIRS";
import { QUADRUPED_RESTS } from "../quadruped-anatomy/QUADRUPED_RESTS";
import { barrelLaws } from "../quadruped-anatomy/barrelLaws";
import { bendQuadrupedJoints } from "../quadruped-anatomy/bendQuadrupedJoints";
import { declareQuadrupedBody } from "../quadruped-anatomy/declareQuadrupedBody";
import { drawQuadrupedHead } from "../quadruped-anatomy/drawQuadrupedHead";
import { measureQuadruped } from "../quadruped-anatomy/measureQuadruped";
import { noseMeasures } from "../quadruped-anatomy/noseMeasures";
import { TACK_DRESSES } from "./TACK_DRESSES";
import { declareTack } from "./declareTack";
import { declareTackSites } from "./declareTackSites";
import { drawTack } from "./drawTack";

/** Body and tack share one rest frame and a single measured total mass. */
export function createEquidArchetype(
  family: string,
  params: AutoMovieArchetypeEquid.IParams,
  seed?: number,
  foal?: AutoMovieArchetypeEquid.IGrowth,
): IAutoMovieModelDeclaration<AutoMovieArchetypeEquid.Affordance> {
  const { withersHeight, girth, mass, saddleBehind } = params;
  const body = {
    ...params.body,
    colors: { ...HORSE_COLORS, ...params.colors },
  };
  const forms = [
    declareTackSites(params),
    ...declareTack(params, params.tack ?? {}),
  ];
  const worn = drawTack(forms);
  const animal = declareQuadrupedBody({
    body,
    withers: withersHeight,
    joints: bendQuadrupedJoints(EQUID_JOINTS, params.angles),
    ranges: params.ranges,
    muzzleRadius: measureQuadruped(body.head.radius, withersHeight),
    section: {
      across: { dimension: "barrelWidthRadius" },
      along: { dimension: "barrelDepthRadius" },
    },
    carried: {
      head: forms.flatMap(({ carried }) => carried?.head ?? []),
      hindquarters: forms.flatMap(({ carried }) => carried?.hindquarters ?? []),
    },
  });
  const { ears } = body.head;
  const length = {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Positive specimen measurement",
  } as const;
  const limits: Record<string, IAutoMovieModelLimit> = {
    withersHeight: length,
    girth: length,
    saddleBehind: length,
    mass: { ...length, unit: "kg", source: "Complete weighed equid and tack" },
  };
  const fixed: Record<string, number | undefined> = {
    withersHeight,
    girth,
    mass,
    saddleBehind,
  };
  fixed.torsoAcross = body.section.across;
  fixed.torsoAlong = body.section.along;
  const torsoProportions = {
    ...length,
    unit: "" as const,
    source: "Barrel section proportions",
  };
  limits.torsoAcross = torsoProportions;
  limits.torsoAlong = torsoProportions;
  if (params.udder) {
    fixed.udderStation = params.udder.station;
    fixed.udderDrop = params.udder.drop;
    limits.udderStation =
      { required: true, unit: "", minimum: 0, maximum: 1, source: "Station along the barrel" };
    limits.udderDrop = length;
  }
  if (foal) {
    fixed.age = foal.age;
    limits.age =
      { unit: "", required: true, minimum: 0, maximum: foal.maximum, source: "Days from birth through weaning" };
  }
  if (ears) {
    limits.earWidth = length;
    limits.earThickness = length;
  }
  const joints = [
    ...animal.joints,
    ...forms.flatMap(({ joints }) => joints ?? []),
  ];
  const sites = forms.flatMap(({ sites }) => sites ?? []);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeEquid.Affordance> = {
    type: "model",
    id: params.id ?? family,
    name: family,
    location: params.location,
    draw: {
      family,
      seed,
      fixed: { ...fixed, ...worn.fixed },
      limits: { ...limits, ...worn.limits },
      units: {
        ...worn.units,
        noseDrop: "m", noseAhead: "m", noseLength: "m",
        ...Object.fromEntries(Object.entries(limits).map(([key, limit]) => [key, limit.unit])),
        barrelWidthRadius: "m",
        barrelDepthRadius: "m",
        ...(ears ? { earDiagonal: "m" as const } : {}),
      },
      laws: {
        ...barrelLaws(),
        ...noseMeasures(body.head),
        ...(ears ? {
          earWidth: { operator: "*" as const, left: ears.width, right: { dimension: "withersHeight" } },
          earThickness: { operator: "*" as const, left: ears.plateThickness, right: { dimension: "withersHeight" } },
          earDiagonal: { type: "distance" as const, offsets: ["earWidth", "earThickness"] as const },
        } : {}),
      },
    },
    parts: [...animal.parts, ...forms.flatMap(({ parts }) => parts ?? [])]
      .map((part) => ({ roughness: 0.8, ...part })),
    connections: [
      ...animal.connections,
      ...forms.flatMap(({ connections }) => connections ?? []),
    ],
    fits: [...animal.fits, ...forms.flatMap(({ fits }) => fits ?? [])],
    unknowns: animal.unknowns,
    equations: animal.equations,
    joints,
    sites: touching(sites),
    lines: forms.flatMap(({ lines }) => lines ?? []).map((line) => ({ roughness: 0.8, ...line })),
    rig: stateLeggedRig({
      root: "trunk",
      contacts: animal.contacts,
      own: {
        sites: QUADRUPED_RESTS,
        couplings: forms.flatMap(({ couplings }) => couplings ?? []),
        materials: QUADRUPED_MATERIALS,
      },
      joints,
      sites,
      feet: AutoMovieArchetypeQuadrupedBody.LIMBS,
      paired: QUADRUPED_PAIRS,
      hangs: true,
    }),
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      ...(body.foot === undefined ? {} : { rests: body.foot }),
    },
  };
  return dressModel(model, params.detail, TACK_DRESSES.worn, () =>
    drawQuadrupedHead(body.head, withersHeight),
  );
}
