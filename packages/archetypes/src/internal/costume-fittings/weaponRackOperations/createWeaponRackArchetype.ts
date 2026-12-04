import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { WeaponRackRecipe } from "../WeaponRackRecipe";
import { AutoMovieArchetypeWeaponRack } from "../../../weapons/AutoMovieArchetypeWeaponRack";

/**
 * A floor weapon rack: a base with a row of slots and a top rail with a notch
 * over each, where swords, clubs and bats stand upright.
 */
export function createWeaponRackArchetype(
  params: AutoMovieArchetypeWeaponRack.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWeaponRack.Affordance,
  AutoMovieArchetypeWeaponRack.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeWeaponRack.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeWeaponRack.Dimension>(
      "weaponRack",
      WeaponRackRecipe.UNITS,
      seed,
      params,
    );
  // The rack is one of the two read stands whole; only its unread mass is drawn.
  const model: ICreateWeaponRackModel =
    draw.model<AutoMovieArchetypeWeaponRack.Model>(
      "model",
      params.model,
      WeaponRackRecipe.MODELS,
    );
  const d: Partial<Record<AutoMovieArchetypeWeaponRack.Dimension, number>> = {
    ...draw.dimensions(WeaponRackRecipe.BANDS),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeWeaponRack.Affordance,
    AutoMovieArchetypeWeaponRack.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "weapon rack",
    draw,
  });
  const half: number = d.width! / 2;
  builder.box(
    "base",
    AutoMovieEngineVector3.create(d.width!, WeaponRackRecipe.BASE, d.depth!),
    AutoMovieEngineVector3.create(0, WeaponRackRecipe.BASE / 2, 0),
    {
      color: "#5a3e2b",
    },
  );
  for (const [id, x] of [
    ["leftPost", -half + WeaponRackRecipe.POST / 2],
    ["rightPost", half - WeaponRackRecipe.POST / 2],
  ] as const)
    builder.rod(
      id,
      WeaponRackRecipe.POST / 2,
      AutoMovieEngineVector3.create(x, WeaponRackRecipe.BASE, 0),
      AutoMovieEngineVector3.create(x, d.height!, 0),
      {
        color: "#5a3e2b",
      },
    );
  builder.box(
    "rail",
    AutoMovieEngineVector3.create(
      d.width!,
      WeaponRackRecipe.POST,
      WeaponRackRecipe.POST,
    ),
    AutoMovieEngineVector3.create(
      0,
      d.height! - WeaponRackRecipe.POST / 2,
      0,
    ),
    {
      color: "#5a3e2b",
    },
  );
  const inner: number = d.width! - 2 * WeaponRackRecipe.POST;
  for (const [slot, rail, k] of [
    ["slot1", "rail1", 0],
    ["slot2", "rail2", 1],
    ["slot3", "rail3", 2],
    ["slot4", "rail4", 3],
    ["slot5", "rail5", 4],
    ["slot6", "rail6", 5],
  ] as const) {
    const x: number =
      -inner / 2 + (inner * (k + 0.5)) / WeaponRackRecipe.SLOTS;
    builder.affordance({
      id: slot,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(x, WeaponRackRecipe.BASE, 0),
      ),
      extent: null,
      width: inner / WeaponRackRecipe.SLOTS,
      depth: d.depth!,
    });
    builder.affordance({
      id: rail,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x,
          d.height! - WeaponRackRecipe.POST / 2,
          WeaponRackRecipe.POST / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
  }
  return builder.build(d.mass!);
}

interface ICreateWeaponRackModel {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeWeaponRack.Dimension, number>>
  >;
}
