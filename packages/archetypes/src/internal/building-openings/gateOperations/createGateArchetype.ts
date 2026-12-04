import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeGate } from "../../../architecture/AutoMovieArchetypeGate";

/**
 * Build a turnstile with one cabinet and an arm, or a speed gate with opposed
 * cabinets and two wings.
 */
export function createGateArchetype(
  params: AutoMovieArchetypeGate.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeGate.Affordance,
  AutoMovieArchetypeGate.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGate.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGate.Dimension>(
      "gate",
      AutoMovieArchetypeGate.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeGate.Kind = params.kind;
  const model: ICreateModel = draw.model<AutoMovieArchetypeGate.Passage>(
    "lane",
    params.lane,
    AutoMovieArchetypeGate.PASSAGES[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeGate.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeGate.BANDS[kind],
      AutoMovieArchetypeGate.BANDS,
    ),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGate.Affordance,
    AutoMovieArchetypeGate.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: `${kind === "turnstile" ? "turnstile" : "speed gate"} ${model.name} mm`,
    draw,
  });
  const lane: number = d.passage!;
  const width: number = d.width!;
  const height: number = d.height!;
  const length: number = d.length!;
  const x: number = lane / 2 + width / 2;
  const steel: string = "#b9bec4";
  const sides: readonly (readonly [string, number])[] =
    kind === "turnstile"
      ? [["cabinet-right", -1]]
      : [
          ["cabinet-left", 1],
          ["cabinet-right", -1],
        ];
  for (const [id, sign] of sides)
    builder.box(
      id,
      AutoMovieEngineVector3.create(width, height, length),
      AutoMovieEngineVector3.create(sign * x, height / 2, 0),
      {
        color: steel,
      },
    );
  const barrier: number = d.barrier!;
  if (kind === "turnstile")
    builder.rod(
      "arm",
      d.arm! / 2,
      AutoMovieEngineVector3.create(-lane / 2, barrier, 0),
      AutoMovieEngineVector3.create(-lane / 2 + d.reach!, barrier, 0),
      { color: "#55595f" },
    );
  else
    for (const [id, sign] of [
      ["wing-left", 1],
      ["wing-right", -1],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(
          lane / 2,
          barrier - WING_FOOT,
          ESTIMATES.wing,
        ),
        AutoMovieEngineVector3.create(
          (sign * lane) / 4,
          (barrier + WING_FOOT) / 2,
          0,
        ),
        { color: "#d6e6ef" },
      );
  builder.affordance({
    id: "passage",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: lane,
    height,
  });
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(-x, height, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  return builder.build(d.mass!);
}

interface ICreateModel {
  name: AutoMovieArchetypeGate.Passage | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeGate.Dimension, number>>
  >;
}

/*
 * A speed gate wing's lower edge above the floor, metres: the Speedlane Swing
 * elevation's 200 mm.
 */
const WING_FOOT: number = 0.2;

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `wing`, a swing gate's wing thickness.
 */
const ESTIMATES: Readonly<IEstimates> = { wing: 0.02 };

interface IEstimates {
  wing: number;
}
