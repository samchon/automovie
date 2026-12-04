import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeMirror } from "../../../architecture/AutoMovieArchetypeMirror";

/**
 * A mirror: a framed mirror on a wall, or a standing (cheval) mirror on the
 * floor.
 */
export function createMirrorArchetype(
  params: AutoMovieArchetypeMirror.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMirror.Affordance,
  AutoMovieArchetypeMirror.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMirror.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeMirror.Dimension>(
      "mirror",
      AutoMovieArchetypeMirror.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeMirror.Kind = params.kind;
  const size: ICreateSize = draw.model<AutoMovieArchetypeMirror.Size>(
    "size",
    params.size,
    AutoMovieArchetypeMirror.SIZES[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeMirror.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeMirror.BANDS[kind],
      AutoMovieArchetypeMirror.BANDS,
    ),
    ...size.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeMirror.Affordance,
    AutoMovieArchetypeMirror.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "glass",
    id: params.id,
    name:
      size.name === undefined
        ? "standing mirror"
        : `wall mirror ${size.name}`,
    draw,
  });
  const width: number = d.width!;
  const height: number = d.height!;
  let centre: ReturnType<typeof AutoMovieEngineVector3.create>;
  if (kind === "wall") {
    const frame: number = d.frame!;
    const offset: number = d.offset!;
    const bottom: number = d.bottom!;
    centre = AutoMovieEngineVector3.create(0, bottom + height / 2, offset);
    builder.box(
      "frame",
      AutoMovieEngineVector3.create(
        width + 2 * frame,
        height + 2 * frame,
        offset,
      ),
      AutoMovieEngineVector3.create(0, bottom + height / 2, offset / 2),
      { color: "#b9bec4" },
    );
  } else {
    const panel: number = height - ESTIMATES.foot;
    centre = AutoMovieEngineVector3.create(
      0,
      ESTIMATES.foot + panel / 2,
      ESTIMATES.panel / 2,
    );
    builder.box(
      "panel",
      AutoMovieEngineVector3.create(width, panel, ESTIMATES.panel),
      AutoMovieEngineVector3.create(0, ESTIMATES.foot + panel / 2, 0),
      {
        color: "#a9825a",
      },
    );
    for (const [id, sign] of [
      ["foot-left", 1],
      ["foot-right", -1],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(
          ESTIMATES.panel,
          ESTIMATES.foot,
          d.depth!,
        ),
        AutoMovieEngineVector3.create(
          (sign * (width - ESTIMATES.panel)) / 2,
          ESTIMATES.foot / 2,
          0,
        ),
        {
          color: "#a9825a",
        },
      );
  }
  builder.affordance({
    id: "face",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      centre,
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width,
    depth: kind === "wall" ? height : height - ESTIMATES.foot,
  });
  return builder.build(d.mass!);
}

interface ICreateSize {
  name: AutoMovieArchetypeMirror.Size | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeMirror.Dimension, number>>
  >;
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `panel`, a standing mirror's frame thickness;
 * `foot`, its feet's height.
 */
const ESTIMATES: Readonly<IEstimates> = {
  panel: 0.03,
  foot: 0.04,
};

interface IEstimates {
  panel: number;
  foot: number;
}
