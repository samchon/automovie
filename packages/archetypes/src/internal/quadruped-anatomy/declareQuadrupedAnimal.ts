import type { IAutoMovieModelDeclaration, IAutoMovieModelOption } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { declareEquipmentDraw } from "../quadruped-equipment/declareEquipmentDraw";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import { CREATE_COHORT_QUADRUPED_TEMPO } from "../quadruped-placement/CREATE_COHORT_QUADRUPED_TEMPO";
import { CANINE_JOINT_ANGLES } from "./CANINE_JOINT_ANGLES";
import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { declareQuadrupedBody } from "./declareQuadrupedBody";
import { declareQuadrupedFrame } from "./declareQuadrupedFrame";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import type { QuadrupedProportion } from "./QuadrupedProportion";

/** The barrel's radii, which the compiler solves from each row's girth. */
const BARREL = {
  across: { dimension: "barrelWidthRadius" },
  along: { dimension: "barrelDepthRadius" },
} as const;

/** The radius of a round bar with a measured girth. */
const rounded = (girth: string) =>
  ({ type: "ellipse-radius", girth, across: "round", along: "round", axis: "across" }) as const;

/** The figure a bar's radius rests on: its girth where one is measured. */
function radiusOf(
  bar: "neck" | "head",
  radius: QuadrupedProportion,
  withers: number,
  girth: number | undefined,
): Record<string, number> {
  if (girth !== undefined) return { [`${bar}Girth`]: girth };
  return typeof radius === "number" ? { [`${bar}Radius`]: radius * withers } : {};
}

/** Each selected row supplies its own geometry, masses and equipment limits. */
export function declareQuadrupedAnimal<Id extends string>(
  props: IDeclareQuadrupedAnimalProps<Id>,
): IAutoMovieModelDeclaration<Id | CreateCohortQuadrupedAffordance> {
  const { lead, equipment, rows } = props;
  const tack = declareEquipmentDraw(lead, equipment);
  const bare = props.mass === undefined && lead === undefined && equipment === undefined
    && rows.every((row) => row.bareMass !== undefined);
  const variants = rows.map((row) => {
    const { key, withers, girth, body, hump } = row;
    const { ears } = body.head;
    const leadFragments = lead ? [declareQuadrupedLead(lead)] : [];
    const equipmentFragments = equipment
      ? [declareQuadrupedEquipment({ params: equipment, hump })]
      : [];
    const fragments = [...row.fragments, ...leadFragments, ...equipmentFragments];
    const { trunk, track } = declareQuadrupedFrame({ body, withers, section: BARREL });
    const skeleton = declareQuadrupedBody({
      body, withers, section: BARREL, foot: row.foot, ears: row.ears,
      // The dog's measured angles stand in for every species declared here.
      angles: CANINE_JOINT_ANGLES,
      muzzleRadius: { dimension: "headRadius" },
      carried: {
        head: fragments.flatMap(({ carried }) => carried?.head ?? []),
        neck: fragments.flatMap(({ carried }) => carried?.neck ?? []),
      },
    });
    const when = { axis: "cohort", option: key };
    const option: IAutoMovieModelOption = {
      choices: row.choices,
      figures: {
        withersHeight: withers, girth, neckLength: row.neckLength, neckPitch: row.neckPitch,
        backHeight: body.back * withers, round: 1,
        ...radiusOf("neck", body.neck.radius, withers, row.girths?.neck),
        ...radiusOf("head", body.head.radius, withers, row.girths?.head),
        torsoAcross: body.section.across, torsoAlong: body.section.along,
        ...(bare ? { mass: row.bareMass! } : {}),
        ...(ears ? { earWidth: ears.width * withers, earThickness: ears.plateThickness * withers } : {}),
      },
      laws: {
        barrelWidthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "across" },
        barrelDepthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "along" },
        ...(row.girths?.neck === undefined ? {} : { neckRadius: rounded("neckGirth") }),
        ...(row.girths?.head === undefined ? {} : { headRadius: rounded("headGirth") }),
        trunkLength: scaled(1, trunk), limbTrack: scaled(1, track),
        ...(ears ? { earDiagonal: { type: "distance", offsets: ["earWidth", "earThickness"] } } as const : {}),
      },
    };
    return {
      key, option, entity: skeleton.entity,
      parts: [...skeleton.parts, ...fragments.flatMap((f) => f.parts)].map((part) => ({ ...part, when })),
      connections: [...skeleton.connections, ...fragments.flatMap((f) => f.connections ?? [])].map(
        (connection) => ({ ...connection, when }),
      ),
      joints: skeleton.joints.map((joint) => ({ ...joint, when })),
      sites: [
        ...row.fragments.flatMap((f) => f.sites ?? []),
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
        ...QUADRUPED_UNITS, ...tack.units, neckLength: "m", neckPitch: "degrees",
        neckRadius: "m", neckGirth: "m", headGirth: "m", round: "", trunkLength: "m", limbTrack: "m", backHeight: "m", headRadius: "m",
        torsoAcross: "", torsoAlong: "", barrelWidthRadius: "m", barrelDepthRadius: "m",
        earWidth: "m", earThickness: "m", earDiagonal: "m",
      },
      fixed: { ...tack.fixed, mass: props.mass, tempo: props.tempo },
      bands: { tempo: CREATE_COHORT_QUADRUPED_TEMPO },
      choices: { cohort: {
        value: props.cohort,
        options: Object.fromEntries(variants.map(({ key, option }) => [key, option])),
      } },
      limits: {
        ...tack.limits,
        ...(bare ? {} : {
          mass: { required: true, unit: "kg", minimum: 0, maximum: null, open: "minimum", source: "Positive complete animal mass including tack" },
        } as const),
      },
      laws: tack.laws,
    },
    parts: variants.flatMap((v) => v.parts),
    connections: variants.flatMap((v) => v.connections),
    joints: variants.flatMap((v) => v.joints),
    sites: variants.flatMap((v) => v.sites),
    entity: variants[0]!.entity,
    physics: { mass: { dimension: "mass" }, material: "skin" },
  };
}
