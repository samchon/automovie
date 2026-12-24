import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import { QUADRUPED_RESTS } from "./QUADRUPED_RESTS";
import { declareEquipmentDraw } from "../quadruped-equipment/declareEquipmentDraw";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";
import { QUADRUPED_PAIRS } from "./QUADRUPED_PAIRS";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import type { QuadrupedProportion } from "./QuadrupedProportion";
import { bendQuadrupedJoints } from "./bendQuadrupedJoints";
import { changeQuadrupedBody } from "./changeQuadrupedBody";
import { declareQuadrupedBody } from "./declareQuadrupedBody";
import { declareQuadrupedFrame } from "./declareQuadrupedFrame";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { measureQuadruped } from "./measureQuadruped";
import { reshapesQuadruped } from "./reshapesQuadruped";

/** The barrel's radii, which the compiler solves from each row's girth. */
const BARREL = {
  across: { dimension: "barrelWidthRadius" },
  along: { dimension: "barrelDepthRadius" },
} as const;

/** What the author states of the animal's own size. */
const SPECIMEN: IAutoMovieModelLimit = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive specimen measurement",
};

/** Each selected row supplies its own geometry, masses and equipment limits. */
export function declareQuadrupedAnimal<Id extends string>(
  props: IDeclareQuadrupedAnimalProps<Id>,
): IAutoMovieModelDeclaration<Id | CreateCohortQuadrupedAffordance> {
  const { lead, equipment, rows, build } = props;
  const tack = declareEquipmentDraw(lead, equipment);
  const bent = bendQuadrupedJoints(props.joints, build?.angles);
  // The cohort's measured weight is that of its own bare body only.
  const bare = props.mass === undefined && lead === undefined && equipment === undefined
    && !reshapesQuadruped(build) && rows.every((row) => row.bareMass !== undefined);
  const variants = rows.map((row) => {
    const { key, humps } = row;
    const body = changeQuadrupedBody(row.body, build?.body);
    const withers: number = build?.withers ?? row.withers;
    const scale: number = withers / row.withers;
    const { ears } = body.head;
    const own = row.fragments({ body, withers, scale });
    const leadFragments = lead ? [declareQuadrupedLead(lead)] : [];
    const equipmentFragments = equipment
      ? [declareQuadrupedEquipment({ params: equipment, humps })]
      : [];
    const fragments = [...own, ...leadFragments, ...equipmentFragments];
    const { trunk, track } = declareQuadrupedFrame({ body, withers, section: BARREL });
    const skeleton = declareQuadrupedBody({
      body, withers, section: BARREL,
      ears: ears === undefined ? row.ears : undefined,
      joints: bent,
      ranges: build?.ranges,
      muzzleRadius: { dimension: "headRadius" },
      carried: {
        head: fragments.flatMap(({ carried }) => carried?.head ?? []),
        neck: fragments.flatMap(({ carried }) => carried?.neck ?? []),
      },
    });
    const reach = neckOf(body, withers);
    const neck = radiusOf("neck", body.neck.radius, withers, scaledGirth(row.girths?.neck, scale));
    const head = radiusOf("head", body.head.radius, withers, scaledGirth(row.girths?.head, scale));
    const fore = radiusOf("fore", quantity("foreRadius"), withers, scaledGirth(row.girths?.fore, scale));
    const when = { axis: "cohort", option: key };
    const option: IAutoMovieModelOption = {
      choices: row.choices,
      figures: {
        ...(build?.withers === undefined ? { withersHeight: withers } : {}),
        ...(build?.girth === undefined ? { girth: row.girth * scale } : {}),
        backHeight: body.back * withers, round: 1,
        ...reach.figures,
        ...neck.figures,
        ...head.figures,
        ...fore.figures,
        torsoAcross: body.section.across, torsoAlong: body.section.along,
        ...(bare ? { mass: row.bareMass! } : {}),
        ...(ears ? { earWidth: ears.width * withers, earThickness: ears.plateThickness * withers } : {}),
      },
      laws: {
        barrelWidthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "across" },
        barrelDepthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "along" },
        ...reach.laws,
        ...neck.laws,
        ...head.laws,
        ...fore.laws,
        ...row.laws,
        trunkLength: scaled(1, trunk), limbTrack: scaled(1, track),
        ...(ears ? { earDiagonal: { type: "distance", offsets: ["earWidth", "earThickness"] } } as const : {}),
      },
    };
    return {
      key, option, entity: skeleton.entity,
      parts: [...skeleton.parts, ...fragments.flatMap((f) => f.parts)].map((
        part,
      ) => ({ ...part, when })),
      connections: [...skeleton.connections, ...fragments.flatMap((f) => f.connections ?? [])].map(
        (connection) => ({ ...connection, when }),
      ),
      unknowns: skeleton.unknowns.map((unknown) => ({ ...unknown, when })),
      equations: skeleton.equations.map((equation) => ({ ...equation, when })),
      joints: skeleton.joints.map((joint) => ({ ...joint, when })),
      sites: [
        ...own.flatMap((f) => f.sites ?? []),
        ...leadFragments.flatMap((f) => f.sites ?? []),
        ...equipmentFragments.flatMap((f) => f.sites ?? []),
      ].map((site) => ({ ...site, when })),
    };
  });
  return {
    type: "model", location: props.location, id: props.id ?? props.family, name: props.name,
    draw: {
      family: props.family, seed: props.seed,
      units: {
        ...QUADRUPED_UNITS, ...tack.units, ...props.units,
        neckLength: "m", neckPitch: "degrees", neckRise: "m", neckRun: "m", foreGirth: "m", foreRadius: "m",
        neckRadius: "m", neckGirth: "m", headGirth: "m", round: "", trunkLength: "m", limbTrack: "m", backHeight: "m", headRadius: "m",
        torsoAcross: "", torsoAlong: "", barrelWidthRadius: "m", barrelDepthRadius: "m",
        earWidth: "m", earThickness: "m", earDiagonal: "m",
      },
      fixed: {
        ...tack.fixed, mass: props.mass,
        withersHeight: build?.withers, girth: build?.girth,
      },
      choices: { cohort: {
        value: props.cohort,
        options: Object.fromEntries(variants.map(({ key, option }) => [key, option])),
      } },
      limits: {
        ...tack.limits,
        ...(build?.withers === undefined ? {} : { withersHeight: SPECIMEN }),
        ...(build?.girth === undefined ? {} : { girth: SPECIMEN }),
        ...(bare ? {} : {
          mass: { required: true, unit: "kg", minimum: 0, maximum: null, open: "minimum", source: "Positive complete animal mass including tack" },
        } as const),
      },
      laws: tack.laws,
    },
    parts: variants.flatMap((v) => v.parts),
    connections: variants.flatMap((v) => v.connections),
    unknowns: variants.flatMap((v) => v.unknowns),
    equations: variants.flatMap((v) => v.equations),
    joints: variants.flatMap((v) => v.joints),
    sites: touching(variants.flatMap((v) => v.sites)),
    entity: variants[0]!.entity,
    rig: stateLeggedRig({
      entity: variants[0]!.entity,
      own: { sites: QUADRUPED_RESTS },
      joints: variants[0]!.joints,
      // A site that only some cohorts have cannot be named for all of them.
      sites: variants[0]!.sites.filter(({ id }) => variants.every(({ sites }) => sites.some((
        site,
      ) => site.id === id))),
      feet: AutoMovieArchetypeQuadrupedBody.LIMBS,
      paired: QUADRUPED_PAIRS,
      hangs: true,
    }),
    physics: { mass: { dimension: "mass" }, material: "skin" },
  };
}

/**
 * The neck from its root to the poll: its length and pitch where the body states
 * them, and otherwise how far the poll lies above and ahead of the root.
 */
function neckOf(
  { neck, head: { poll } }: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  withers: number,
): Required<Pick<IAutoMovieModelOption, "figures" | "laws">> {
  if (!("length" in poll))
    return {
      figures: {
        neckRise: (poll.rise + neck.root) * withers,
        neckRun: poll.ahead * withers,
      },
      laws: { neckLength: { type: "distance", offsets: ["neckRise", "neckRun"] } },
    };
  const length = measureQuadruped(poll.length, withers);
  return typeof length === "number"
    ? { figures: { neckPitch: poll.pitch, neckLength: length }, laws: {} }
    : { figures: { neckPitch: poll.pitch }, laws: { neckLength: scaled(1, length) } };
}

/**
 * What decides a round bar's radius: the radius itself where the body states a
 * number, and otherwise the girth measured round it.
 */
function radiusOf(
  bar: "neck" | "head" | "fore",
  radius: QuadrupedProportion,
  withers: number,
  girth: number | undefined,
): Required<Pick<IAutoMovieModelOption, "figures" | "laws">> {
  if (typeof radius === "number")
    return { figures: { [`${bar}Radius`]: radius * withers }, laws: {} };
  if (girth === undefined) return { figures: {}, laws: {} };
  return {
    figures: { [`${bar}Girth`]: girth },
    laws: {
      [`${bar}Radius`]: {
        type: "ellipse-radius",
        girth: `${bar}Girth`,
        across: "round",
        along: "round",
        axis: "across",
      },
    },
  };
}

/** A cohort's measured girth on an animal of another height. */
function scaledGirth(
  girth: number | undefined,
  scale: number,
): number | undefined {
  return girth === undefined ? undefined : girth * scale;
}
