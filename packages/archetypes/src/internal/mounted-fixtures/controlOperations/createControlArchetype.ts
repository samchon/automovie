import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeControl } from "../../../architecture/AutoMovieArchetypeControl";

/** A hand control on a panel: a ball lever or a selector dial. */
export function createControlArchetype(
  params: AutoMovieArchetypeControl.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeControl.Affordance,
  AutoMovieArchetypeControl.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeControl.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeControl.Dimension>(
      "control",
      AutoMovieArchetypeControl.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeControl.Kind = params.kind;
  const d: Record<"height", number> = draw.dimensions(
    AutoMovieArchetypeControl.BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeControl.Affordance,
    AutoMovieArchetypeControl.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: kind === "lever" ? "ball lever" : "selector dial",
    draw,
  });
  const y: number = d.height;
  const black: string = "#1d1d1d";
  if (kind === "dial") {
    const head: number = AutoMovieArchetypeControl.SELECTOR.head;
    const proud: number = AutoMovieArchetypeControl.SELECTOR.proud;
    builder.rod(
      "head",
      head / 2,
      AutoMovieEngineVector3.create(0, y, 0),
      AutoMovieEngineVector3.create(0, y, proud),
      {
        color: black,
      },
    );
    builder.affordance({
      id: "dial",
      kind: "knob",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, y, proud),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "precision",
      travel: AutoMovieArchetypeControl.SELECTOR.turn,
      reverse: AutoMovieArchetypeControl.SELECTOR.turn,
      parts: ["head"],
    });
    return builder.build(AutoMovieArchetypeControl.SELECTOR.mass);
  }
  const model: ICreateModel = draw.model<AutoMovieArchetypeControl.Lever>(
    "lever",
    params.lever,
    AutoMovieArchetypeControl.LEVERS,
  );
  const lever: Readonly<
    Record<AutoMovieArchetypeControl.LeverDimension, number>
  > = {
    length: model.figures.length!,
    knob: model.figures.knob!,
    arm: model.figures.arm!,
    hub: model.figures.hub!,
    bore: model.figures.bore!,
    mass: model.figures.mass!,
  };
  const rise: number = RISE * AutoMovieArchetypeUnits.DEGREE;
  const hub: ReturnType<typeof AutoMovieEngineVector3.create> =
    AutoMovieEngineVector3.create(0, y, lever.bore / 2);
  const knob: ReturnType<typeof AutoMovieEngineVector3.create> =
    AutoMovieEngineVector3.create(
      0,
      y + lever.length * Math.cos(rise),
      lever.bore / 2 + lever.length * Math.sin(rise),
    );
  const steel: string = "#2b2b2e";
  builder.rod(
    "hub",
    lever.hub / 2,
    AutoMovieEngineVector3.create(0, y, 0),
    AutoMovieEngineVector3.create(0, y, lever.bore),
    {
      color: steel,
    },
  );
  builder.rod("arm", lever.arm / 2, hub, knob, { color: steel });
  builder.ball("ball", lever.knob / 2, knob, { color: black });
  builder.affordance({
    id: "shaft",
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, y, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    parts: ["hub", "arm", "ball"],
  });
  builder.affordance({
    id: "knob",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      knob,
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: lever.knob,
    rides: "shaft",
  });
  return builder.build(lever.mass);
}

interface ICreateModel {
  name: AutoMovieArchetypeControl.Lever | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeControl.Dimension, number>>
  >;
}

/*
 * A DIN 6337 lever's arm off the plane square to its bore, degrees: the
 * drawing's 20.
 */
const RISE: number = 20;
