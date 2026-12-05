import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import type { IArmourProfileCell } from "./IArmourProfileCell";
import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import { createArmourProfile } from "./createArmourProfile";
import { ArmourRecipe } from "./ArmourRecipe";

/**
 * Fit a digital costume piece from its admitted record.
 *
 * Each type builds its hollow form. The pre-fit record determines its saved
 * dimensions and the wear frame stays at the model origin.
 * Parameter kind: The selected costume form.
 * Parameter cellsOf: Builds the hollow costume shell cells.
 * Parameter params: An optional body measure along with the corresponding costume
 * record and dimensions.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function CostumeConstruction(
  kind: AutoMovieArchetypeArmour.Kind,
  params: Omit<AutoMovieArchetypeArmour.IParams, "kind">,
  seed: number | undefined,
  cellsOf: (profile: IArmourProfileProfile) => readonly IArmourProfileCell[],
): AutoMovieArchetype<
  AutoMovieArchetypeArmour.Affordance,
  AutoMovieArchetypeArmour.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeArmour.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeArmour.Dimension>(
      "armour",
      ArmourRecipe.UNITS,
      seed,
      params,
    );

  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeArmour.Model,
    AutoMovieArchetypeArmour.Dimension
  > = draw.model<AutoMovieArchetypeArmour.Model>(
    "model",
    params.model,
    ArmourRecipe.MODELS[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeArmour.Dimension, number>> = {
    ...draw.dimensions(ArmourRecipe.BANDS[kind], ArmourRecipe.BANDS),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeArmour.Affordance,
    AutoMovieArchetypeArmour.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: kind,
    material: "steel",
    draw,
  });
  const steel: ICostumeConstructionSteel = {
    color: "#8f979e",
    surface: "steel",
  };
  const m: Partial<IAutoMovieBodyMeasure> | undefined = params.measure;
  if (m !== undefined) admitMeasure(kind, m);
  const profile: IArmourProfileProfile = createArmourProfile(
    kind,
    model.name!,
    d,
    m,
  );
  let cells: readonly IArmourProfileCell[];
  try {
    cells = cellsOf(profile);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "armour",
      axis: "measure",
      value: params.measure,
      feasible: null,
      reason: error.message,
      fix: "supply fitting dimensions compatible with the selected piece's actual positive wall and cavity",
    });
  }
  for (const cell of cells)
    builder.convex(
      cell.id,
      cell.prepared ?? cell.points,
      AutoMovieEngineVector3.create(0, 0, 0),
      {
        ...(kind === "mail"
          ? { color: "#6f757b", surface: "steel" as const }
          : steel),
        ...(cell.rotation === undefined ? {} : { rotation: cell.rotation }),
      },
    );
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
  });

  // Plate publishes provisional glance metadata; current flight/melee outcomes do not consume it. Mail declares none.
  return builder.build(d.mass!, {
    rests: "steel",
    ...(kind === "mail" ? {} : { outcome: { glance: ArmourRecipe.GLANCE } }),
  });
}

/**
 * Admit only the body's dimensions this kind uses, without inventing
 * anthropometric bands.
 */
function admitMeasure(
  kind: AutoMovieArchetypeArmour.Kind,
  measure: Partial<IAutoMovieBodyMeasure>,
): void {
  const required: Readonly<
    Record<
      AutoMovieArchetypeArmour.Kind,
      readonly (keyof IAutoMovieBodyMeasure)[]
    >
  > = {
    openHelmet: ["headRadius"],
    closedHelmet: ["headRadius"],
    brimmedHelmet: ["headRadius"],
    cuirass: ["chestBreadth", "chestDepth", "shoulderHeight", "waistHeight"],
    mail: ["chestBreadth", "chestDepth"],
    gauntlet: ["forearmRadius", "hand"],
    vambrace: ["forearmRadius", "forearm"],
    greave: ["shankRadius", "shank"],
  };
  for (const field of required[kind]) {
    const value: number | undefined = measure[field];
    if (value === undefined || value <= 0)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "armour",
        axis: `measure.${field}`,
        value,
        feasible: null,
        reason: `${kind} needs a positive ${field} in metres`,
        fix: `supply the body's measured ${field} above zero`,
      });
  }
  if (kind === "cuirass" && measure.shoulderHeight! <= measure.waistHeight!)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "armour",
      axis: "measure.shoulderHeight",
      value: measure.shoulderHeight,
      feasible: null,
      reason:
        "a cuirass needs the shoulders above the waist to have a positive height",
      fix: "supply canonical body heights with shoulderHeight above waistHeight",
    });
}

interface ICostumeConstructionSteel {
  color: string;
  surface: "steel";
}
