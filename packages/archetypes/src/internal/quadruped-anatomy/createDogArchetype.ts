import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { touching } from "../contact-surfaces/touching";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import { QUADRUPED_RESTS } from "./QUADRUPED_RESTS";
import { CANINE_JOINT_ANGLES } from "./CANINE_JOINT_ANGLES";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import type { DogCohort } from "./DogCohort";
import { QUADRUPED_PAIRS } from "./QUADRUPED_PAIRS";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import type { QuadrupedProportion } from "./QuadrupedProportion";
import { buildDogBody } from "./buildDogBody";
import { declareDogEars } from "./declareDogEars";
import { declareQuadrupedBody } from "./declareQuadrupedBody";
import { declareQuadrupedLead } from "./declareQuadrupedLead";

const LENGTH: IAutoMovieModelLimit = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "A physical collar and lead require positive lengths",
};

/** What the author states of the dog's own size. */
const SPECIMEN: IAutoMovieModelLimit = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive specimen measurement",
};

/** The compiler selects one complete row for the torso, limbs, ears and lead. */
export function createDogArchetype(
  params: AutoMovieArchetypeDog.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDog.Affordance> {
  const { collar, build } = params;
  const s = DOG_SKELETON_SITES;
  const variants = (["pet", "show", "sled"] as const).map((cohort) => {
    const body = changeDogBody(buildDogBody(cohort), build?.body);
    const own = DOG_RECIPE_MODELS[cohort];
    const withers: number = build?.withers ?? own.withersHeight;
    const scale: number = withers / own.withersHeight;
    const plates = body.head.ears;
    const option: IAutoMovieModelOption = {
      figures: {
        ...(build?.withers === undefined ? { withersHeight: withers } : {}),
        ...(build?.girth === undefined ? { girth: own.girth * scale } : {}),
        neckGirth: AutoMovieArchetypeUnits.CENTIMETRE * DOG_BODY_MEASURES[cohort].neck * scale,
        foreGirth: AutoMovieArchetypeUnits.CENTIMETRE * DOG_BODY_MEASURES[cohort].foreCircumference * scale,
        ...(plates ? { earWidth: plates.width * withers, earThickness: plates.plateThickness * withers } : {}),
      },
    };
    const ears = plates
      ? undefined
      : declareDogEars(
          cohort,
          (typeof body.head.radius === "number" ? body.head.radius : s.headRadius) * withers,
          scale,
          body.colors.coat,
        );
    const lead = collar === undefined
      ? undefined
      : declareQuadrupedLead(collar, collar.handHeight);
    const skeleton = declareQuadrupedBody({
      body,
      withers,
      section: {
        across: { dimension: "barrelWidthRadius" },
        along: { dimension: "barrelDepthRadius" },
      },
      angles: { ...CANINE_JOINT_ANGLES, ...build?.angles },
      ranges: build?.ranges,
      muzzleRadius: { dimension: "headRadius" },
      ears: ears === undefined ? undefined : true,
      carried: lead?.carried,
    });
    const when = { axis: "cohort", option: cohort };
    return {
      cohort,
      option,
      body,
      parts: [...skeleton.parts, ...(ears?.parts ?? []), ...(lead?.parts ?? [])].map(
        (part) => ({ ...part, when }),
      ),
      connections: [...skeleton.connections, ...(ears?.connections ?? []), ...(lead?.connections ?? [])].map(
        (connection) => ({ ...connection, when }),
      ),
      unknowns: skeleton.unknowns.map((unknown) => ({ ...unknown, when })),
      equations: skeleton.equations.map((equation) => ({ ...equation, when })),
      joints: skeleton.joints,
      entity: skeleton.entity,
      sites: lead?.sites,
    };
  });
  // Limb chains, joint limits and every proportion below come from the same rig
  // for every cohort.
  const rig = variants[0]!;
  const { neck, head, section } = rig.body;
  const { poll, radius: headRadius } = head;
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
        earWidth: "m", earThickness: "m", earDiagonal: "m",
      },
      fixed: {
        mass: params.mass, withersHeight: build?.withers, girth: build?.girth,
        collarWidth: collar?.width, collarThickness: collar?.thickness,
        leadLength: collar?.leadLength, leadRadius: collar?.leadRadius,
        torsoAcross: section.across, torsoAlong: section.along,
        round: 1,
      },
      limits: {
        mass: { required: true, unit: "kg", minimum: 0, maximum: null, open: "minimum", source: "Positive whole-body mass including tack" },
        ...(build?.withers === undefined ? {} : { withersHeight: SPECIMEN }),
        ...(build?.girth === undefined ? {} : { girth: SPECIMEN }),
        collarWidth: { ...LENGTH, maximum: collar === undefined ? null : "neckLength", source: "The collar width must fit between the neck root and poll" }, collarThickness: LENGTH, leadLength: LENGTH,
        leadRadius: { ...LENGTH, maximum: Number.MAX_VALUE / 2, source: "The grip diameter must be finite" },
      },
      choices: {
        cohort: {
          value: params.cohort,
          options: Object.fromEntries(variants.map(({ cohort, option }) => [cohort, option])) as Record<DogCohort, IAutoMovieModelOption>,
        },
      },
      laws: {
        barrelWidthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "across" },
        barrelDepthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "along" },
        neckRadius: typeof neck.radius === "number"
          ? ofWithers(neck.radius)
          : { type: "ellipse-radius", girth: "neckGirth", across: "round", along: "round", axis: "across" },
        boneRadius: { type: "ellipse-radius", girth: "foreGirth", across: "round", along: "round", axis: "across" },
        loinDrop: {
          operator: "-",
          left: { operator: "*", left: s.hipDrop, right: { dimension: "withersHeight" } },
          right: { dimension: "barrelDepthRadius" },
        },
        buttockRun: { operator: "*", left: s.buttockBehind, right: { dimension: "withersHeight" } },
        rumpSpan: { type: "distance", offsets: ["loinDrop", "buttockRun"] },
        headRadius: ofWithers(headRadius),
        ...(head.ears === undefined ? {} : { earDiagonal: { type: "distance", offsets: ["earWidth", "earThickness"] } } as const),
        ...(collar === undefined
          ? {}
          : "length" in poll
            ? { neckLength: ofWithers(poll.length) }
            : {
                neckRise: ofWithers(poll.rise + neck.root),
                neckRun: ofWithers(poll.ahead),
                neckLength: { type: "distance", offsets: ["neckRise", "neckRun"] },
              } as const),
      },
    },
    parts: variants.flatMap(({ parts }) => parts),
    connections: variants.flatMap(({ connections }) => connections),
    unknowns: variants.flatMap(({ unknowns }) => unknowns),
    equations: variants.flatMap(({ equations }) => equations),
    joints: rig.joints,
    entity: rig.entity,
    rig: stateLeggedRig({
      entity: rig.entity, own: { sites: QUADRUPED_RESTS }, joints: rig.joints, sites: rig.sites ?? [],
      feet: AutoMovieArchetypeQuadrupedBody.LIMBS, paired: QUADRUPED_PAIRS, hangs: true,
    }),
    sites: touching(rig.sites ?? []),
    physics: { mass: { dimension: "mass" }, material: "skin" },
  };
}

/**
 * The stock dog under the author's proportions. Limbs stated by their lengths
 * and stance take the place of the source rig's chains.
 */
function changeDogBody(
  own: AutoMovieArchetypeQuadrupedBody.IBody,
  stated: AutoMovieArchetypeQuadrupedBody.IBuild["body"],
): AutoMovieArchetypeQuadrupedBody.IBody {
  const body: AutoMovieArchetypeQuadrupedBody.IBody = { ...own, ...stated };
  const { lengths, stance } = body;
  return stated?.chains === undefined
    && lengths.fore !== undefined && lengths.hind !== undefined
    && stance.fore !== undefined && stance.hind !== undefined
    ? { ...body, chains: undefined }
    : body;
}

/** A length of the body as a law over the height the draw selects. */
function ofWithers(
  length: QuadrupedProportion,
): IAutoMovieModelDeclaration.IArithmetic<string> {
  return typeof length === "number"
    ? { operator: "*", left: length, right: { dimension: "withersHeight" } }
    : { operator: "*", left: 1, right: length };
}
