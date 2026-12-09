import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_BANDS } from "./ARMOUR_BANDS";
import { ARMOUR_GLANCE } from "./ARMOUR_GLANCE";
import { ARMOUR_MODELS } from "./ARMOUR_MODELS";
import { ARMOUR_UNITS } from "./ARMOUR_UNITS";
import type { IArmourProfileCell } from "./IArmourProfileCell";
import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import type { ICostumeConstructionSteel } from "./ICostumeConstructionSteel";
import { admitCostumeMeasure } from "./admitCostumeMeasure";
import { createArmourProfile } from "./createArmourProfile";

/**
 * Fit a digital costume piece from its admitted record.
 *
 * Each type builds its hollow form. The pre-fit record determines its saved
 * dimensions and the wear frame stays at the model origin.
 *
 * @param kind The selected costume form.
 * @param params An optional body measure along with the corresponding costume
 *   record and dimensions.
 * @param seed Uses the original named draw session to resolve omitted
 *   settings.
 * @param cellsOf Builds the hollow costume shell cells.
 * @returns The digital model and its authored contact frames.
 * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue profile
 *   cannot use.
 */
export function buildCostumeConstruction(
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
      ARMOUR_UNITS,
      seed,
      params,
    );

  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeArmour.Model,
    AutoMovieArchetypeArmour.Dimension
  > = draw.model<AutoMovieArchetypeArmour.Model>(
    "model",
    params.model,
    ARMOUR_MODELS[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeArmour.Dimension, number>> = {
    ...draw.dimensions(ARMOUR_BANDS[kind], ARMOUR_BANDS),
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
  if (m !== undefined) admitCostumeMeasure(kind, m);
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

  builder.publish({ kind: "armour", fitted: m ?? null, height: profile.outer.y });

  // Plate publishes provisional glance metadata; current flight/melee outcomes do not consume it. Mail declares none.
  return builder.build(d.mass!, {
    rests: "steel",
    ...(kind === "mail" ? {} : { outcome: { glance: ARMOUR_GLANCE } }),
  });
}
