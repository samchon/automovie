import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { CANINE_JOINT_ANGLES } from "./CANINE_JOINT_ANGLES";
import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";
import { DOG_RECIPE_TEMPO } from "./DOG_RECIPE_TEMPO";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import type { DogCohort } from "./DogCohort";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { buildDogBody } from "./buildDogBody";
import { DOG_TORSO } from "./DOG_TORSO";
import { declareDogEars } from "./declareDogEars";
import { declareQuadrupedBody } from "./declareQuadrupedBody";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";

const LENGTH: IAutoMovieModelLimit = {
  minimum: 0, maximum: null, open: "minimum", unit: "m",
  source: "A physical collar and lead require positive lengths",
};

/** The compiler selects one complete row for the torso, limbs, ears and lead. */
export function createDogArchetype(
  params: AutoMovieArchetypeDog.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDog.Affordance> {
  const { collar } = params;
  const s = DOG_SKELETON_SITES;
  const option = (name: DogCohort): IAutoMovieModelOption => ({
    figures: {
      ...DOG_RECIPE_MODELS[name],
      neckGirth: AutoMovieArchetypeUnits.CENTIMETRE * DOG_BODY_MEASURES[name].neck,
      foreGirth: AutoMovieArchetypeUnits.CENTIMETRE * DOG_BODY_MEASURES[name].foreCircumference,
    },
  });
  const variants = (["pet", "show", "sled"] as const).map((cohort) => {
    const body = buildDogBody(cohort);
    const { withersHeight } = DOG_RECIPE_MODELS[cohort];
    const ears = declareDogEars(cohort, s.headRadius * withersHeight!);
    const lead = collar === undefined ? undefined : declareQuadrupedLead(
      collar, collar.handHeight,
    );
    const skeleton = declareQuadrupedBody({
      body,
      withers: withersHeight!,
      foot: "paw",
      section: { across: { dimension: "barrelWidthRadius" }, along: { dimension: "barrelDepthRadius" } },
      angles: CANINE_JOINT_ANGLES,
      muzzleRadius: { dimension: "headRadius" },
      ears: true,
      carried: lead?.carried,
    });
    const when = { axis: "cohort", option: cohort };
    return {
      parts: [...skeleton.parts, ...ears.parts, ...(lead?.parts ?? [])].map((part) => ({ ...part, when })),
      connections: [...skeleton.connections, ...(ears.connections ?? []), ...(lead?.connections ?? [])].map(
        (connection) => ({ ...connection, when }),
      ),
      joints: skeleton.joints,
      entity: skeleton.entity,
      sites: lead?.sites,
    };
  });
  // Limb chains and joint limits come from the same rig for every cohort.
  const [rig] = variants;
  return {
    id: params.id ?? "dog",
    type: "model",
    location: params.location,
    name: "Siberian Husky",
    draw: {
      family: "dog",
      seed,
      units: {
        ...QUADRUPED_UNITS,
        collarThickness: "m", leadLength: "m", leadRadius: "m",
        torsoAcross: "m", torsoAlong: "m", barrelWidthRadius: "m", barrelDepthRadius: "m",
        loinDrop: "m", buttockRun: "m", rumpSpan: "m", headRadius: "m",
        neckRise: "m", neckRun: "m", neckLength: "m",
        neckGirth: "m", foreGirth: "m", neckRadius: "m", boneRadius: "m", round: "",
      },
      fixed: {
        mass: params.mass, tempo: params.tempo,
        collarWidth: collar?.width, collarThickness: collar?.thickness,
        leadLength: collar?.leadLength, leadRadius: collar?.leadRadius,
        torsoAcross: DOG_TORSO.across, torsoAlong: DOG_TORSO.along,
        round: 1,
      },
      limits: {
        mass: { required: true, unit: "kg", minimum: 0, maximum: null, open: "minimum", source: "Positive whole-body mass including tack" },
        collarWidth: { ...LENGTH, maximum: collar === undefined ? null : "neckLength", source: "The collar width must fit between the neck root and poll" }, collarThickness: LENGTH, leadLength: LENGTH,
        leadRadius: { ...LENGTH, maximum: Number.MAX_VALUE / 2, source: "The grip diameter must be finite" },
      },
      choices: {
        cohort: {
          value: params.cohort,
          options: { pet: option("pet"), show: option("show"), sled: option("sled") },
        },
      },
      bands: { tempo: DOG_RECIPE_TEMPO },
      laws: {
        barrelWidthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "across" },
        barrelDepthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "along" },
        neckRadius: { type: "ellipse-radius", girth: "neckGirth", across: "round", along: "round", axis: "across" },
        boneRadius: { type: "ellipse-radius", girth: "foreGirth", across: "round", along: "round", axis: "across" },
        loinDrop: {
          operator: "-",
          left: { operator: "*", left: s.hipDrop, right: { dimension: "withersHeight" } },
          right: { dimension: "barrelDepthRadius" },
        },
        buttockRun: { operator: "*", left: s.buttockBehind, right: { dimension: "withersHeight" } },
        rumpSpan: { type: "distance", offsets: ["loinDrop", "buttockRun"] },
        headRadius: { operator: "*", left: s.headRadius, right: { dimension: "withersHeight" } },
        ...(collar === undefined ? {} : {
          neckRise: { operator: "*", left: s.pollRise + s.neckRoot, right: { dimension: "withersHeight" } },
          neckRun: { operator: "*", left: s.pollAhead, right: { dimension: "withersHeight" } },
          neckLength: { type: "distance", offsets: ["neckRise", "neckRun"] },
        } as const),
      },
    },
    parts: variants.flatMap(({ parts }) => parts),
    connections: variants.flatMap(({ connections }) => connections),
    joints: rig!.joints,
    entity: rig!.entity,
    sites: rig!.sites,
    physics: { mass: { dimension: "mass" }, material: "skin" },
  };
}
