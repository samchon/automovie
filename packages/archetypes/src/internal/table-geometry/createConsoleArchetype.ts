import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { CONSOLE_DATA_CONSOLE } from "./CONSOLE_DATA_CONSOLE";
import { AutoMovieArchetypeConsole } from "../../furniture/AutoMovieArchetypeConsole";

/** Build a console with two end panels and a recessed equipment body. */
export function createConsoleArchetype(
  params: AutoMovieArchetypeConsole.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeConsole.Affordance,
  AutoMovieArchetypeConsole.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeConsole.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeConsole.Dimension>(
      "console",
      AutoMovieArchetypeConsole.UNITS,
      seed,
      params,
    );
  const size: ICreateSize = draw.model<AutoMovieArchetypeConsole.Size>(
    "size",
    params.size,
    AutoMovieArchetypeConsole.SIZES,
  );
  const d: Record<AutoMovieArchetypeConsole.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeConsole.BANDS),
    width: size.figures.width!,
  };
  const width: number = d.width;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeConsole.Affordance,
    AutoMovieArchetypeConsole.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: `control console ${size.name}`,
    draw,
  });
  const panel: number = ESTIMATES.panel;
  const rear: number =
    CONSOLE_DATA_CONSOLE.depth -
    CONSOLE_DATA_CONSOLE.surface;
  const front: number =
    rear + CONSOLE_DATA_CONSOLE.surface / 2;
  const under: number =
    d.height - CONSOLE_DATA_CONSOLE.thickness;
  const grey: string = "#5a5f66";
  builder.box(
    "surface",
    AutoMovieEngineVector3.create(
      width,
      CONSOLE_DATA_CONSOLE.thickness,
      CONSOLE_DATA_CONSOLE.surface,
    ),
    AutoMovieEngineVector3.create(
      0,
      d.height - CONSOLE_DATA_CONSOLE.thickness / 2,
      front,
    ),
    { color: "#c9c4b8" },
  );
  for (const [id, sign] of [
    ["panel-left", 1],
    ["panel-right", -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(
        panel,
        under,
        CONSOLE_DATA_CONSOLE.surface,
      ),
      AutoMovieEngineVector3.create(
        sign * (width / 2 - panel / 2),
        under / 2,
        front,
      ),
      { color: grey },
    );
  builder.box(
    "equipment",
    AutoMovieEngineVector3.create(width, d.height, rear),
    AutoMovieEngineVector3.create(0, d.height / 2, rear / 2),
    {
      color: grey,
    },
  );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, front),
    ),
    extent: null,
    width: width,
    depth: CONSOLE_DATA_CONSOLE.surface,
  });
  builder.affordance({
    id: "edge",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        d.height,
        CONSOLE_DATA_CONSOLE.depth,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length: width,
  });
  return builder.build(d.mass);
}

interface ICreateSize {
  name: AutoMovieArchetypeConsole.Size | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeConsole.Dimension, number>>
  >;
}

/**
 * The construction size no source read gives, metres, an estimate no act reads
 * and no band declares: `panel`, an end panel's thickness under the work
 * surface.
 */
const ESTIMATES: Readonly<IEstimates> = { panel: 0.03 };

interface IEstimates {
  panel: number;
}
