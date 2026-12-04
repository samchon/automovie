import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCue } from "../../../sport/AutoMovieArchetypeCue";

/** A two-piece pool cue lying on the floor along `X`, its tip toward `+X`. */
export function createCueArchetype(
  params: AutoMovieArchetypeCue.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCue.Affordance,
  AutoMovieArchetypeCue.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCue.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCue.Dimension>(
      "cue",
      AutoMovieArchetypeCue.UNITS,
      seed,
      params,
    );
  const buttModel: ICreateButtModel = draw.model<AutoMovieArchetypeCue.Butt>(
    "buttSize",
    params.buttSize,
    AutoMovieArchetypeCue.BUTTS,
  );
  const shaft: ICreateShaft = draw.model<AutoMovieArchetypeCue.Shaft>(
    "shaft",
    params.shaft,
    AutoMovieArchetypeCue.SHAFTS,
  );
  const d: Record<AutoMovieArchetypeCue.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeCue.BANDS),
    butt: buttModel.figures.butt!,
    tip: shaft.figures.tip!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCue.Affordance,
    AutoMovieArchetypeCue.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id: params.id,
    name: `pool cue, ${buttModel.name} butt, ${shaft.name} shaft`,
    draw,
  });
  const butt: number = d.butt / 2;
  const half: number = d.length / 2;
  const back: number = -half;
  const tip: number = d.tip / 2;
  const middle: number = (butt + tip) / 2;
  builder.rod(
    "butt",
    butt,
    AutoMovieEngineVector3.create(back, butt, 0),
    AutoMovieEngineVector3.create(0, butt, 0),
    {
      color: "#3b2414",
    },
  );
  builder.rod(
    "shaft-back",
    (butt + middle) / 2,
    AutoMovieEngineVector3.create(0, butt, 0),
    AutoMovieEngineVector3.create(half / 2, butt, 0),
    {
      color: "#e8d8b8",
    },
  );
  builder.rod(
    "shaft-front",
    (middle + tip) / 2,
    AutoMovieEngineVector3.create(half / 2, butt, 0),
    AutoMovieEngineVector3.create(half, butt, 0),
    {
      color: "#e8d8b8",
    },
  );
  builder.affordance({
    id: "butt",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(back / 2, butt, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: d.butt,
    length: half,
  });
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(half / 2, butt, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "precision",
    length: half,
  });
  builder.affordance({
    id: "tip",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(half, butt, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}

interface ICreateButtModel {
  name: AutoMovieArchetypeCue.Butt | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeCue.Dimension, number>>>;
}

interface ICreateShaft {
  name: AutoMovieArchetypeCue.Shaft | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeCue.Dimension, number>>>;
}
