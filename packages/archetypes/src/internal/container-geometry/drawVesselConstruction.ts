import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { ARCHETYPE_SHAPES_SIDES } from "../path-clearance/ARCHETYPE_SHAPES_SIDES";
import type { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";
import { AutoMovieArchetypeVesselData } from "./AutoMovieArchetypeVesselData";

import type { IVesselConstructionDrawResult } from "./IVesselConstructionDrawResult";
import type { IVesselConstructionDrawModel } from "./IVesselConstructionDrawModel";
import type { VesselConstructionBuilder } from "./VesselConstructionBuilder";
import type { VesselConstructionDrawContact } from "./VesselConstructionDrawContact";

/**
 * Resolve recorded sizing, then lay out the shared open floor, walls and
 * surfaces.
 */
export function drawVesselConstruction<Id extends AutoMovieArchetypeVessel.Affordance>(
  kind: AutoMovieArchetypeVessel.Kind,
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): IVesselConstructionDrawResult<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeVessel.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeVessel.Dimension>(
      "vessel",
      AutoMovieArchetypeVesselData.UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<AutoMovieArchetypeVessel.Dimension, number>> =
    session.dimensions(AutoMovieArchetypeVesselData.BANDS[kind]);
  // A bowl or an ashtray is one of the read models whole.
  const model: IVesselConstructionDrawModel = session.model<AutoMovieArchetypeVessel.Model>(
    "model",
    params.model,
    AutoMovieArchetypeVesselData.MODELS[kind],
  );
  const read: Partial<Record<AutoMovieArchetypeVessel.Dimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const d: Record<AutoMovieArchetypeVessel.Dimension, number> = {
    diameter: read.diameter!,
    height: read.height!,
    mass: read.mass!,
  };
  const builder: VesselConstructionBuilder<Id | VesselConstructionDrawContact> = new AutoMovieArchetypeBuilder({
    material:
      kind === "bowl"
        ? "ceramic"
        : kind === "ashtray" || kind === "vase"
          ? "glass"
          : "steel",
    id: params.id,
    name: kind,
    draw: session,
  });
  const r: number = d.diameter / 2;
  const color: string = AutoMovieArchetypeVesselData.COLORS[kind];
  builder.rod(
    "floor",
    r,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, AutoMovieArchetypeVesselData.WALL, 0),
    { color },
  );
  for (const [id, size, at] of [
    [
      "wallFront",
      AutoMovieEngineVector3.create(
        d.diameter,
        d.height - AutoMovieArchetypeVesselData.WALL,
        AutoMovieArchetypeVesselData.WALL,
      ),
      AutoMovieEngineVector3.create(
        0,
        (d.height + AutoMovieArchetypeVesselData.WALL) / 2,
        r - AutoMovieArchetypeVesselData.WALL / 2,
      ),
    ],
    [
      "wallBack",
      AutoMovieEngineVector3.create(
        d.diameter,
        d.height - AutoMovieArchetypeVesselData.WALL,
        AutoMovieArchetypeVesselData.WALL,
      ),
      AutoMovieEngineVector3.create(
        0,
        (d.height + AutoMovieArchetypeVesselData.WALL) / 2,
        -r + AutoMovieArchetypeVesselData.WALL / 2,
      ),
    ],
    [
      "wallLeft",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeVesselData.WALL,
        d.height - AutoMovieArchetypeVesselData.WALL,
        d.diameter - 2 * AutoMovieArchetypeVesselData.WALL,
      ),
      AutoMovieEngineVector3.create(
        r - AutoMovieArchetypeVesselData.WALL / 2,
        (d.height + AutoMovieArchetypeVesselData.WALL) / 2,
        0,
      ),
    ],
    [
      "wallRight",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeVesselData.WALL,
        d.height - AutoMovieArchetypeVesselData.WALL,
        d.diameter - 2 * AutoMovieArchetypeVesselData.WALL,
      ),
      AutoMovieEngineVector3.create(
        -r + AutoMovieArchetypeVesselData.WALL / 2,
        (d.height + AutoMovieArchetypeVesselData.WALL) / 2,
        0,
      ),
    ],
  ] as const)
    builder.box(id, size, at, { color });
  builder.affordance({
    id: "rim",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: d.diameter,
    depth: d.diameter,
  });
  // Keep the rectangular site inside both the walls and the round floor hull.
  const supportedSpan: number = Math.min(
    d.diameter - 2 * AutoMovieArchetypeVesselData.WALL,
    d.diameter * Math.cos(Math.PI / ARCHETYPE_SHAPES_SIDES) * Math.SQRT1_2,
  );
  builder.affordance({
    id: "inside",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, AutoMovieArchetypeVesselData.WALL, 0),
    ),
    extent: null,
    materialPart: "floor",
    width: supportedSpan,
    depth: supportedSpan,
  });
  return { builder, d };
}
