import type { IAutoMovieModelDeclaration, IAutoMovieModelOption } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { declareEquipmentDraw } from "../quadruped-equipment/declareEquipmentDraw";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import { CREATE_COHORT_QUADRUPED_TEMPO } from "../quadruped-placement/CREATE_COHORT_QUADRUPED_TEMPO";
import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { declareQuadrupedBody } from "./declareQuadrupedBody";
import { declareQuadrupedFrame } from "./declareQuadrupedFrame";
import { declareQuadrupedLead } from "./declareQuadrupedLead";

/** The barrel's radii, which the compiler solves from each row's girth. */
const BARREL = {
  across: { dimension: "barrelWidthRadius" },
  along: { dimension: "barrelDepthRadius" },
} as const;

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
    const neckRadius = body.neck.radius * withers;
    const leadFragments = lead ? [declareQuadrupedLead(lead, neckRadius)] : [];
    const equipmentFragments = equipment
      ? [declareQuadrupedEquipment({ params: equipment, hump })]
      : [];
    const fragments = [...row.fragments, ...leadFragments, ...equipmentFragments];
    const { trunk, track } = declareQuadrupedFrame({ body, withers, section: BARREL });
    const skeleton = declareQuadrupedBody({
      body, withers, section: BARREL, foot: row.foot, ears: row.ears,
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
        neckRadius, backHeight: body.back * withers, headRadius: body.head.radius * withers,
        torsoAcross: body.section.across, torsoAlong: body.section.along,
        ...(bare ? { mass: row.bareMass! } : {}),
        ...(ears ? { earWidth: ears.width * withers, earThickness: ears.plateThickness * withers } : {}),
      },
      laws: {
        barrelWidthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "across" },
        barrelDepthRadius: { type: "ellipse-radius", girth: "girth", across: "torsoAcross", along: "torsoAlong", axis: "along" },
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
        neckRadius: "m", trunkLength: "m", limbTrack: "m", backHeight: "m", headRadius: "m",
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
