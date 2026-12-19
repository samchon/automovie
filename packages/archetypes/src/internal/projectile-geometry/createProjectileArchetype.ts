import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_MODELS } from "../stage-prop-geometry/PROJECTILE_MODELS";
import { PROJECTILE_UNITS } from "../stage-prop-geometry/PROJECTILE_UNITS";
import { PROJECTILE_BANDS } from "./PROJECTILE_BANDS";
import { declareProjectileBall } from "./declareProjectileBall";
import { declareProjectileCartridge } from "./declareProjectileCartridge";
import { declareProjectileShaft } from "./declareProjectileShaft";

/**
 * Draw and compile something a weapon launches, a hand throws or a soldier
 * loads. An arrow, a bolt and a round shot are each one catalogued object.
 */
export function createProjectileArchetype(
  params: AutoMovieArchetypeProjectile.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const { kind, model: value, id } = params;
  const { arrow, bolt, roundShot } = PROJECTILE_MODELS;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "projectile",
    units: PROJECTILE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          ball: { bands: PROJECTILE_BANDS.ball },
          arrow: {
            bands: PROJECTILE_BANDS.arrow,
            choices: {
              model: {
                value,
                options: {
                  westminster: { figures: arrow!.westminster },
                  az472: { figures: arrow!.az472 },
                },
              },
            },
          },
          bolt: {
            bands: PROJECTILE_BANDS.bolt,
            choices: {
              model: {
                value,
                options: {
                  nmm11461: { figures: bolt!.nmm11461 },
                  met33754: { figures: bolt!.met33754 },
                },
              },
            },
          },
          roundShot: {
            choices: {
              model: {
                value,
                options: {
                  sixPounder: { figures: roundShot!.sixPounder },
                  twelvePounder: { figures: roundShot!.twelvePounder },
                },
              },
            },
          },
          grenade: { bands: PROJECTILE_BANDS.grenade },
          cartridge: { bands: PROJECTILE_BANDS.cartridge },
          stone: { bands: PROJECTILE_BANDS.stone },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    kind === "cartridge"
      ? declareProjectileCartridge(dimensions.value, id)
      : kind === "arrow" || kind === "bolt"
        ? declareProjectileShaft(kind, dimensions.value, id)
        : declareProjectileBall(kind, dimensions.value, id),
  );
}
