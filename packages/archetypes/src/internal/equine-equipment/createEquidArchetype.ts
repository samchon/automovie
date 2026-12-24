import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { touching } from "../contact-surfaces/touching";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import { HORSE_COLORS } from "../quadruped-anatomy/HORSE_COLORS";
import { QUADRUPED_RESTS } from "../quadruped-anatomy/QUADRUPED_RESTS";
import { EQUINE_JOINTS } from "../equine-body-placement/EQUINE_JOINTS";
import { QUADRUPED_PAIRS } from "../quadruped-anatomy/QUADRUPED_PAIRS";
import { bendQuadrupedJoints } from "../quadruped-anatomy/bendQuadrupedJoints";
import { declareQuadrupedBody } from "../quadruped-anatomy/declareQuadrupedBody";
import { measureQuadruped } from "../quadruped-anatomy/measureQuadruped";
import { declareEquineSites } from "./declareEquineSites";
import { declareEquineTack } from "./declareEquineTack";
import { drawEquineTack } from "./drawEquineTack";

/** Body and tack share one rest frame and a single measured total mass. */
export function createEquidArchetype(
  family: string,
  params: AutoMovieArchetypeEquine.IParams,
  seed?: number,
  foal?: { age: number; maximum: number },
): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
  const { withersHeight, girth, mass, saddleBehind } = params;
  const body = { ...params.body, colors: { ...HORSE_COLORS, ...params.colors } };
  const forms = [declareEquineSites(params), ...declareEquineTack(params, params.tack ?? {})];
  const worn = drawEquineTack(forms);
  const animal = declareQuadrupedBody({
    body,
    withers: withersHeight,
    joints: bendQuadrupedJoints(EQUINE_JOINTS, params.angles),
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
    fixed.earWidth = ears.width * withersHeight;
    fixed.earThickness = ears.plateThickness * withersHeight;
    limits.earWidth = length;
    limits.earThickness = length;
  }
  const joints = [
    ...animal.joints,
    ...forms.flatMap(({ joints }) => joints ?? []),
  ];
  const sites = forms.flatMap(({ sites }) => sites ?? []);
  return {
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
        ...Object.fromEntries(Object.entries(limits).map(([key, limit]) => [key, limit.unit])),
        barrelWidthRadius: "m",
        barrelDepthRadius: "m",
        ...(ears ? { earDiagonal: "m" as const } : {}),
      },
      laws: {
        barrelWidthRadius: {
          type: "ellipse-radius",
          girth: "girth",
          across: "torsoAcross",
          along: "torsoAlong",
          axis: "across",
        },
        barrelDepthRadius: {
          type: "ellipse-radius",
          girth: "girth",
          across: "torsoAcross",
          along: "torsoAlong",
          axis: "along",
        },
        ...(ears ? { earDiagonal: { type: "distance" as const, offsets: ["earWidth", "earThickness"] as const } } : {}),
      },
    },
    parts: [...animal.parts, ...forms.flatMap(({ parts }) => parts ?? [])],
    connections: [
      ...animal.connections,
      ...forms.flatMap(({ connections }) => connections ?? []),
    ],
    unknowns: animal.unknowns,
    equations: animal.equations,
    joints,
    sites: touching(sites),
    lines: forms.flatMap(({ lines }) => lines ?? []),
    rig: stateLeggedRig({
      root: "trunk",
      contacts: animal.contacts,
      own: { sites: QUADRUPED_RESTS },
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
}
