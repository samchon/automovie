import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { PROJECTILE_MODELS } from "../stage-prop-geometry/PROJECTILE_MODELS";
import { PROJECTILE_UNITS } from "../stage-prop-geometry/PROJECTILE_UNITS";
import { PROJECTILE_BANDS } from "./PROJECTILE_BANDS";
import { declareProjectileBall } from "./declareProjectileBall";
import { declareProjectileCartridge } from "./declareProjectileCartridge";
import { declareProjectileShaft } from "./declareProjectileShaft";

type Dimension = AutoMovieArchetypeProjectile.Dimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** Thickness of a feather's vane where its author states none, metres. Authored. */
const VANE: number = 0.0005;

const POSITIVE_LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured projectile dimension in metres.",
};

const POSITIVE_MASS: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  source: "Measured projectile mass in kilograms.",
};

const OPTIONAL_DRAG: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "",
  source: "Measured drag coefficient on the circular cross-section.",
};

const OPTIONAL_RESTITUTION: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: 1,
  unit: "",
  source: "Measured normal restitution against the target surface.",
};

/**
 * Declare something a weapon launches, a hand throws or a soldier loads. The
 * kinds with catalogued specimens or published ranges draw from them, or take
 * every size from the author; unstated measurements must be supplied explicitly.
 */
export function createProjectileArchetype(
  params: AutoMovieArchetypeProjectile.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const {
    kind, model, sizes, fletching,
    id: _id, location: _location, ground: _ground, material: _material, grip: _grip,
    ...stated
  } = params;
  const { arrow, bolt, roundShot } = PROJECTILE_MODELS;
  const fixed: Partial<Record<Dimension, number>> = { ...stated };
  if (fletching !== undefined) {
    fixed.featherLength = fletching.length;
    fixed.featherHeight = fletching.height;
    fixed.featherPlace = fletching.place;
    fixed.featherMass = fletching.mass;
    fixed.featherThickness = fletching.thickness ?? VANE;
  }
  const shaft: Limits = {
    pinch: within("Authored nocking pinch distance ahead of the nock."),
    dragCoefficient: OPTIONAL_DRAG,
    ...(params.headMass === undefined
      ? {}
      : { headMass: { ...POSITIVE_MASS, source: "The head has a mass." } }),
    ...(fletching === undefined
      ? {}
      : {
          featherLength: within("The feathers lie on the shaft's length."),
          featherHeight: { ...POSITIVE_LENGTH, source: "A feather stands off the shaft." },
          featherPlace: within("The feathers start ahead of the nock."),
          featherMass: { ...POSITIVE_MASS, source: "The feathers have a mass." },
          featherThickness: { ...POSITIVE_LENGTH, source: "A feather's vane has a thickness." },
        }),
  };
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "projectile",
    units: PROJECTILE_UNITS,
    seed,
    fixed,
    constraints: [
      {
        terms: { fuzeRadius: 2, diameter: -1 },
        maximum: 0,
        reason: "Grenade fuze must fit on the body.",
      },
      ...(kind === "grenade"
        ? [{
            terms: { diameter: 1, length: -1 },
            maximum: 0,
            reason: "The grenade's length holds its body and the fuze on it.",
          }]
        : []),
      // @todo The relation of a grip or a part that lies wholly on a round shaft
      // replaces the rows below.
      {
        terms: { pinch: 1.5, length: -1 },
        maximum: 0,
        reason: "Nocking pinch handle must lie on the shaft.",
      },
      {
        terms: { pinch: 1.5, head: 1, length: -1 },
        maximum: 0,
        reason: "Nocking pinch handle must lie on the shaft behind its head.",
      },
      {
        terms: { featherPlace: 1, featherLength: 1, length: -1 },
        maximum: 0,
        reason: "The feathers lie on the shaft.",
      },
      {
        terms: { featherPlace: 1, featherLength: 1, head: 1, length: -1 },
        maximum: 0,
        reason: "The feathers lie on the shaft behind its head.",
      },
    ],
    choices: {
      kind: {
        value: kind,
        options: {
          ball: {
            limits: {
              diameter: POSITIVE_LENGTH,
              mass: POSITIVE_MASS,
              dragCoefficient: OPTIONAL_DRAG,
              restitution: OPTIONAL_RESTITUTION,
            },
          },
          arrow: {
            limits: {
              ...shaft,
              // A head is the author's to add, since neither record measures one.
              ...(headed(params)
                ? {
                    head: within("The head is a part of the arrow's length."),
                    headWidth: { ...POSITIVE_LENGTH, source: "The head has a width." },
                  }
                : {}),
            },
            choices: {
              sizes: specimenChoice<Dimension>(
                sizes, PROJECTILE_BANDS.arrow, PROJECTILE_UNITS, undefined,
                {
                  choices: {
                    model: {
                      value: model,
                      options: {
                        westminster: { figures: arrow!.westminster },
                        az472: {
                          figures: arrow!.az472,
                          limits: { diameter: POSITIVE_LENGTH },
                        },
                      },
                    },
                  },
                  fixes: ["diameter", "mass"],
                },
              ),
            },
          },
          bolt: {
            limits: shaft,
            choices: {
              sizes: specimenChoice<Dimension>(
                sizes, PROJECTILE_BANDS.bolt, PROJECTILE_UNITS,
                { head: within("The head is a part of the bolt's length.") },
                {
                  choices: {
                    model: {
                      value: model,
                      options: {
                        nmm11461: {
                          figures: bolt!.nmm11461,
                          limits: {
                            headWidth: {
                              ...POSITIVE_LENGTH,
                              source: "Measured bolt head width for NMM 11461.",
                            },
                            mass: {
                              ...POSITIVE_MASS,
                              source: "Measured bolt mass for NMM 11461.",
                            },
                          },
                        },
                        met33754: {
                          figures: bolt!.met33754,
                          limits: {
                            diameter: {
                              ...POSITIVE_LENGTH,
                              source: "Measured shaft diameter for Met 33754.",
                            },
                          },
                        },
                      },
                    },
                  },
                  fixes: ["length", "diameter", "head", "headWidth", "mass"],
                },
              ),
            },
          },
          roundShot: {
            limits: {
              dragCoefficient: OPTIONAL_DRAG,
              restitution: OPTIONAL_RESTITUTION,
            },
            choices: {
              sizes: specimenChoice<Dimension>(
                sizes, PROJECTILE_BANDS.roundShot, PROJECTILE_UNITS, undefined,
                {
                  choices: {
                    model: {
                      value: model,
                      options: {
                        sixPounder: { figures: roundShot!.sixPounder },
                        twelvePounder: { figures: roundShot!.twelvePounder },
                      },
                    },
                  },
                  fixes: ["diameter", "mass"],
                },
              ),
            },
          },
          grenade: {
            limits: {
              fuzeRadius: {
                ...POSITIVE_LENGTH,
                source: "Measured grenade fuze radius.",
              },
              dragCoefficient: OPTIONAL_DRAG,
              restitution: OPTIONAL_RESTITUTION,
            },
            choices: {
              sizes: specimenChoice<Dimension>(sizes, PROJECTILE_BANDS.grenade, PROJECTILE_UNITS),
            },
          },
          cartridge: {
            limits: {
              diameter: {
                ...POSITIVE_LENGTH,
                source: "Measured rolled paper cartridge outer diameter.",
              },
            },
            choices: {
              sizes: specimenChoice<Dimension>(sizes, PROJECTILE_BANDS.cartridge, PROJECTILE_UNITS),
            },
          },
          stone: {
            limits: {
              dragCoefficient: OPTIONAL_DRAG,
              restitution: OPTIONAL_RESTITUTION,
            },
            laws: {
              diameter: {
                source: "Sphere.specificGravityDiameter",
                inputs: [
                  { variable: "mass", dimension: "mass" },
                  { variable: "specificGravity", dimension: "gravity" },
                ],
              },
            },
            choices: {
              sizes: specimenChoice<Dimension>(sizes, PROJECTILE_BANDS.stone, PROJECTILE_UNITS),
            },
          },
        },
      },
    },
  };
  if (kind === "cartridge") return declareProjectileCartridge(draw, params);
  if (kind === "arrow" || kind === "bolt")
    return declareProjectileShaft(kind, draw, params, kind === "bolt" || headed(params));
  return declareProjectileBall(kind, draw, params);
}

/** A length that is a part of the shaft's. */
const within = (source: string): IAutoMovieModelLimit<Dimension> => ({
  ...POSITIVE_LENGTH,
  maximum: "length",
  open: "both",
  source,
});

/** Whether the author gave any size of a head. */
function headed(
  { head, headWidth, headMass }: AutoMovieArchetypeProjectile.IParams,
): boolean {
  return head !== undefined ||
    headWidth !== undefined ||
    headMass !== undefined;
}
