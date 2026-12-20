import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_MODELS } from "../stage-prop-geometry/PROJECTILE_MODELS";
import { PROJECTILE_UNITS } from "../stage-prop-geometry/PROJECTILE_UNITS";
import { PROJECTILE_BANDS } from "./PROJECTILE_BANDS";
import { declareProjectileBall } from "./declareProjectileBall";
import { declareProjectileCartridge } from "./declareProjectileCartridge";
import { declareProjectileShaft } from "./declareProjectileShaft";

const POSITIVE_LENGTH: IAutoMovieModelLimit<AutoMovieArchetypeProjectile.Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured projectile dimension in metres.",
};

const POSITIVE_MASS: IAutoMovieModelLimit<AutoMovieArchetypeProjectile.Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  source: "Measured projectile mass in kilograms.",
};

const OPTIONAL_DRAG: IAutoMovieModelLimit<AutoMovieArchetypeProjectile.Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "",
  source: "Measured drag coefficient on the circular cross-section.",
};

const OPTIONAL_RESTITUTION: IAutoMovieModelLimit<AutoMovieArchetypeProjectile.Dimension> = {
  minimum: 0,
  maximum: 1,
  unit: "",
  source: "Measured normal restitution against the target surface.",
};

/**
 * Declare something a weapon launches, a hand throws or a soldier loads. An
 * arrow, a bolt and a round shot select from catalogued specimens; unstated
 * measurements must be supplied explicitly.
 */
export function createProjectileArchetype(
  params: AutoMovieArchetypeProjectile.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const { kind, model, id: _id, location: _location, ground: _ground, ...fixed } = params;
  const { arrow, bolt, roundShot } = PROJECTILE_MODELS;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeProjectile.Dimension> = {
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
      {
        terms: { pinch: 1.5, length: -1 },
        maximum: 0,
        reason: "Nocking pinch handle must lie on the shaft.",
      },
      {
        terms: { pinch: 1.5, head: 1, length: -1 },
        maximum: 0,
        reason: "Bolt nocking pinch handle must lie on the wooden shaft.",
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
            bands: PROJECTILE_BANDS.arrow,
            limits: {
              pinch: {
                ...POSITIVE_LENGTH,
                maximum: "length",
                open: "both",
                source: "Authored nocking pinch distance ahead of the nock.",
              },
              dragCoefficient: OPTIONAL_DRAG,
            },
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
          },
          bolt: {
            limits: {
              pinch: {
                ...POSITIVE_LENGTH,
                maximum: "length",
                open: "both",
                source: "Authored nocking pinch distance ahead of the nock.",
              },
              dragCoefficient: OPTIONAL_DRAG,
            },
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
          },
          roundShot: {
            limits: {
              dragCoefficient: OPTIONAL_DRAG,
              restitution: OPTIONAL_RESTITUTION,
            },
            choices: {
              model: {
                value: model,
                options: {
                  sixPounder: { figures: roundShot!.sixPounder },
                  twelvePounder: { figures: roundShot!.twelvePounder },
                },
              },
            },
          },
          grenade: {
            bands: PROJECTILE_BANDS.grenade,
            limits: {
              fuzeRadius: {
                ...POSITIVE_LENGTH,
                source: "Measured grenade fuze radius.",
              },
              dragCoefficient: OPTIONAL_DRAG,
              restitution: OPTIONAL_RESTITUTION,
            },
          },
          cartridge: {
            bands: PROJECTILE_BANDS.cartridge,
            limits: {
              diameter: {
                ...POSITIVE_LENGTH,
                source: "Measured rolled paper cartridge outer diameter.",
              },
            },
          },
          stone: {
            bands: PROJECTILE_BANDS.stone,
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
          },
        },
      },
    },
  };
  if (kind === "cartridge") return declareProjectileCartridge(draw, params);
  if (kind === "arrow" || kind === "bolt")
    return declareProjectileShaft(kind, draw, params);
  return declareProjectileBall(kind, draw, params);
}
