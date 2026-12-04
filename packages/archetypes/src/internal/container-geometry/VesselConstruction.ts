import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { ArchetypeShapes } from "../path-clearance/ArchetypeShapes";
import type { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";
import { AutoMovieArchetypeVesselData } from "./AutoMovieArchetypeVesselData";

/*
 * Shared floor and wall geometry with distinct food, ash and display grips.
 */
export namespace VesselConstruction {
  /*
   * The contact ids bowl builds or reads.
   */
  export type BowlContact = "rim" | "inside" | "body";

  /*
   * Build a bowl held from beneath with two hands.
   */
  export function bowl(
    params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
    seed?: number,
  ): AutoMovieArchetype<BowlContact, AutoMovieArchetypeVessel.Dimension> {
    const { builder, d }: ReturnType<typeof draw<BowlContact>> =
      draw<BowlContact>("bowl", params, seed);
    dishGrip(builder, "two-hand");
    return builder.build(d.mass);
  }

  /*
   * The contact ids ashtray builds or reads.
   */
  export type AshtrayContact = "rim" | "inside" | "body";

  /*
   * Build an ashtray grasped from below.
   */
  export function ashtray(
    params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
    seed?: number,
  ): AutoMovieArchetype<AshtrayContact, AutoMovieArchetypeVessel.Dimension> {
    const { builder, d }: ReturnType<typeof draw<AshtrayContact>> =
      draw<AshtrayContact>("ashtray", params, seed);
    dishGrip(builder, "precision");
    return builder.build(d.mass);
  }

  /*
   * The contact ids vase builds or reads.
   */
  export type VaseContact = "rim" | "inside" | "body";

  /*
   * Build a vase at the model origin with a grip around the middle.
   */
  export function vase(
    params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
    seed?: number,
  ): AutoMovieArchetype<VaseContact, AutoMovieArchetypeVessel.Dimension> {
    const { builder, d }: ReturnType<typeof draw<VaseContact>> =
      draw<VaseContact>("vase", params, seed);
    builder.affordance({
      id: "body",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, d.height / 2, 0),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.diameter,
    });
    return builder.build(d.mass);
  }

  /*
   * The values cookingPot accepts at this place in its signature.
   */
  export type CookingPotKind = "saucepan" | "stockpot";

  /*
   * The contact ids cookingPot builds or reads.
   */
  export type CookingPotContact =
    | "rim"
    | "inside"
    | "handle"
    | "leftHandle"
    | "rightHandle";

  /*
   * Build a cooking pot with its own grasp arrangement.
   */
  export function cookingPot(
    kind: CookingPotKind,
    params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
    seed?: number,
  ): AutoMovieArchetype<CookingPotContact, AutoMovieArchetypeVessel.Dimension> {
    const { builder, d }: ReturnType<typeof draw<CookingPotContact>> =
      draw<CookingPotContact>(kind, params, seed);
    const r: number = d.diameter / 2;
    if (kind === "saucepan") {
      builder.rod(
        "handle",
        AutoMovieArchetypeVesselData.GRIP / 2,
        AutoMovieEngineVector3.create(
          r,
          d.height - AutoMovieArchetypeVesselData.GRIP,
          0,
        ),
        AutoMovieEngineVector3.create(
          r + AutoMovieArchetypeVesselData.HANDLE,
          d.height - AutoMovieArchetypeVesselData.GRIP,
          0,
        ),
        {
          color: "#2c2f33",
        },
      );
      builder.affordance({
        id: "handle",
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(
            r + AutoMovieArchetypeVesselData.HANDLE / 2,
            d.height - AutoMovieArchetypeVesselData.GRIP,
            0,
          ),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        grip: "power",
        aperture: AutoMovieArchetypeVesselData.GRIP,
        length: AutoMovieArchetypeVesselData.HANDLE,
      });
    } else {
      for (const [id, sign] of [
        ["leftHandle", 1],
        ["rightHandle", -1],
      ] as const) {
        const x: number = sign * (r + 0.03);
        builder.rod(
          id,
          AutoMovieArchetypeVesselData.GRIP / 2,
          AutoMovieEngineVector3.create(
            x,
            d.height - AutoMovieArchetypeVesselData.GRIP,
            -0.05,
          ),
          AutoMovieEngineVector3.create(
            x,
            d.height - AutoMovieArchetypeVesselData.GRIP,
            0.05,
          ),
          {
            color: "#2c2f33",
          },
        );
        builder.affordance({
          id,
          kind: "handle",
          symmetry: "none",
          frame: AutoMovieArchetypeFrame.facing(
            AutoMovieEngineVector3.create(
              x,
              d.height - AutoMovieArchetypeVesselData.GRIP,
              0,
            ),
            AutoMovieEngineVector3.create(0, 1, 0),
            AutoMovieEngineVector3.create(0, 0, 1),
          ),
          extent: null,
          grip: "hook",
          aperture: AutoMovieArchetypeVesselData.GRIP,
          length: 0.1,
        });
      }
      for (const [id, side, end] of [
        ["leftHandleFront", 1, 1],
        ["leftHandleBack", 1, -1],
        ["rightHandleFront", -1, 1],
        ["rightHandleBack", -1, -1],
      ] as const) {
        const z: number = end * (0.05 - AutoMovieArchetypeVesselData.GRIP / 2);
        builder.rod(
          id,
          AutoMovieArchetypeVesselData.GRIP / 2,
          AutoMovieEngineVector3.create(
            side * (r - AutoMovieArchetypeVesselData.WALL / 2),
            d.height - AutoMovieArchetypeVesselData.GRIP,
            z,
          ),
          AutoMovieEngineVector3.create(
            side * (r + 0.03),
            d.height - AutoMovieArchetypeVesselData.GRIP,
            z,
          ),
          { color: "#2c2f33" },
        );
      }
    }
    return builder.build(d.mass);
  }
}

/*
 * Resolve recorded sizing, then lay out the shared open floor, walls and
 * surfaces.
 */
function draw<Id extends AutoMovieArchetypeVessel.Affordance>(
  kind: AutoMovieArchetypeVessel.Kind,
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): IDrawResult<Id> {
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
  const model: IDrawModel = session.model<AutoMovieArchetypeVessel.Model>(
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
  const builder: Builder<Id | DrawContact> = new AutoMovieArchetypeBuilder({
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
    d.diameter * Math.cos(Math.PI / ArchetypeShapes.SIDES) * Math.SQRT1_2,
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

/*
 * Define a grip from below the bottom floor of a shallow vessel.
 */
function dishGrip(builder: IDishGripBuilder, grip: DishGripGrip): void {
  builder.affordance({
    id: "body",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeVesselData.WALL / 2,
        0,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip,
    aperture: AutoMovieArchetypeVesselData.WALL,
  });
}

/*
 * The model-space construction for the selected contact IDs.
 */
type Builder<Id extends AutoMovieArchetypeVessel.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeVessel.Dimension>;

/*
 * The contact ids every vessel draw builds.
 */
type DrawContact = "inside" | "rim";

/*
 * What draw prepares for its caller.
 */
interface IDrawResult<Id extends AutoMovieArchetypeVessel.Affordance> {
  /*
   * The prepared `builder` this call returns.
   */
  builder: Builder<Id | DrawContact>;

  /*
   * The prepared `d` this call returns.
   */
  d: Record<AutoMovieArchetypeVessel.Dimension, number>;
}

/*
 * The values dishGrip accepts at this place in its signature.
 */
type DishGripGrip = "two-hand" | "precision";

interface IDrawModel {
  name: AutoMovieArchetypeVessel.Model | undefined;
  figures: AutoMovieArchetypeVessel.Figures;
}

interface IDishGripBuilder {
  affordance(contact: Parameters<Builder<"body">["affordance"]>[0]): void;
}
