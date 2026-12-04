import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeShield } from "../../../weapons/AutoMovieArchetypeShield";

/** A buckler, round shield or strapped digital stage shield. */
export function createShieldArchetype(
  params: AutoMovieArchetypeShield.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShield.Affordance,
  AutoMovieArchetypeShield.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeShield.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeShield.Dimension>(
      "shield",
      AutoMovieArchetypeShield.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeShield.Kind = params.kind;
  // A buckler is one of the two Wallace Collection bucklers whole; a round shield has no read model, its bands.
  const model: ICreateModel = draw.model<AutoMovieArchetypeShield.Model>(
    "model",
    params.model,
    AutoMovieArchetypeShield.MODELS[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeShield.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeShield.BANDS[kind],
      AutoMovieArchetypeShield.BANDS,
    ),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeShield.Affordance,
    AutoMovieArchetypeShield.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name:
      kind === "buckler"
        ? "buckler"
        : kind === "round"
          ? "round shield"
          : "strapped stage shield",
    material: kind === "strapped" ? "foam" : "composite",
    acoustic: kind === "strapped" ? "soft" : "wood",
    draw,
  });
  const radius: number = d.diameter! / 2;
  const half: number = AutoMovieArchetypeShield.BOARD[kind] / 2;
  const bar: number = AutoMovieArchetypeShield.GRIP / 2;
  const strapped: boolean = kind === "strapped";
  builder.rod(
    "board",
    radius,
    AutoMovieEngineVector3.create(0, 0, -half),
    AutoMovieEngineVector3.create(0, 0, half),
    {
      color: kind === "buckler" ? "#8a8d91" : "#a9825a",
    },
  );
  builder.ball(
    "boss",
    AutoMovieArchetypeShield.BOSS,
    AutoMovieEngineVector3.create(0, 0, half),
    {
      color: "#6c7076",
    },
  );
  const grip: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    strapped ? radius * 0.45 : 0,
    0,
    -half - bar,
  );
  const along: IAutoMovieVector3 = strapped
    ? AutoMovieEngineVector3.create(0, 1, 0)
    : AutoMovieEngineVector3.create(1, 0, 0);
  const halfGrip: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    along,
    AutoMovieArchetypeShield.BOSS,
  );
  builder.rod(
    "grip",
    bar,
    AutoMovieEngineVector3.subtract(grip, halfGrip),
    AutoMovieEngineVector3.add(grip, halfGrip),
    {
      color: "#4a3324",
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      grip,
      AutoMovieEngineVector3.create(0, 0, -1),
      along,
    ),
    extent: null,
    grip: "power",
    aperture: AutoMovieArchetypeShield.GRIP,
    length: 2 * AutoMovieArchetypeShield.BOSS,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, half),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: d.diameter!,
    depth: d.diameter!,
  });
  builder.affordance({
    id: "boss",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        0,
        half + AutoMovieArchetypeShield.BOSS,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "rim",
    kind: "ledge",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, radius, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  if (strapped) {
    const strapX: number = -radius * 0.38;
    const strapHalf: number = radius * 0.19;
    const strapBack: number = -half - 3 * bar;
    const low: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      strapX,
      -strapHalf,
      strapBack,
    );
    const high: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      strapX,
      strapHalf,
      strapBack,
    );
    builder.rod("forearm-strap", bar, low, high, { color: "#645579" });
    builder.rod(
      "strap-low",
      bar,
      AutoMovieEngineVector3.create(strapX, -strapHalf, -half),
      low,
      {
        color: "#645579",
      },
    );
    builder.rod(
      "strap-high",
      bar,
      AutoMovieEngineVector3.create(strapX, strapHalf, -half),
      high,
      {
        color: "#645579",
      },
    );
    builder.affordance({
      id: "forearm",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(strapX, 0, strapBack + bar),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });

    // Keep the lateral frames available as visual stage marks.
    for (const [id, sign] of [
      ["rim-negative-x", -1],
      ["rim-positive-x", 1],
    ] as const)
      builder.affordance({
        id,
        kind: "ledge",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(sign * radius, 0, 0),
          AutoMovieEngineVector3.create(sign, 0, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
      });
  }

  // Use the backmost depth of the loop, grip or boss to clear the wearer's back.
  const rear: number = Math.min(
    -half - (strapped ? 4 * bar : AutoMovieArchetypeShield.GRIP),
    half - AutoMovieArchetypeShield.BOSS,
  );
  builder.affordance({
    id: "slung",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, rear),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass!);
}

interface ICreateModel {
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeShield.Dimension, number>>
  >;
}
