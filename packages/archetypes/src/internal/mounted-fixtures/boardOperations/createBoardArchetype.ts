import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeBoard } from "../../../architecture/AutoMovieArchetypeBoard";

/** A wall board: a whiteboard, a blackboard or a cork notice board. */
export function createBoardArchetype(
  params: AutoMovieArchetypeBoard.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBoard.Affordance,
  AutoMovieArchetypeBoard.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoard.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoard.Dimension>(
      "board",
      AutoMovieArchetypeBoard.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeBoard.Kind = params.kind;
  const size: ICreateSize = draw.model<AutoMovieArchetypeBoard.Size>(
    "size",
    params.size,
    AutoMovieArchetypeBoard.SIZES[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeBoard.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeBoard.BANDS[kind],
      AutoMovieArchetypeBoard.BANDS,
    ),
    ...size.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoard.Affordance,
    AutoMovieArchetypeBoard.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id: params.id,
    name: `${NAMES[kind]} ${size.name}`,
    draw,
  });
  const height: number = d.height!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const bottom: number = d.mount ?? 0;
  builder.box(
    "board",
    AutoMovieEngineVector3.create(width, height, depth),
    AutoMovieEngineVector3.create(0, bottom + height / 2, depth / 2),
    {
      color:
        kind === "whiteboard"
          ? "#f7f7f7"
          : kind === "blackboard"
            ? "#2f4f3f"
            : "#b98a5a",
    },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bottom + height / 2, depth),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width,
    depth: height,
  });
  if (kind !== "noticeBoard") {
    const tray: number = d.tray!;
    builder.box(
      "tray",
      AutoMovieEngineVector3.create(width, ESTIMATES.lip, tray),
      AutoMovieEngineVector3.create(0, bottom, tray / 2),
      {
        color: "#b9bec4",
      },
    );
    builder.affordance({
      id: "tray",
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, bottom + ESTIMATES.lip / 2, tray),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      length: width,
    });
  }
  return builder.build(d.mass!);
}

interface ICreateSize {
  name: AutoMovieArchetypeBoard.Size | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeBoard.Dimension, number>>
  >;
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `lip`, a tray's lip height.
 */
const ESTIMATES: Readonly<IEstimates> = { lip: 0.02 };

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeBoard.Kind, string>> = {
  whiteboard: "whiteboard",
  blackboard: "blackboard",
  noticeBoard: "notice board",
};

interface IEstimates {
  lip: number;
}
