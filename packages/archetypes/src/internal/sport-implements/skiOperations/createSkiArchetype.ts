import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSki } from "../../../sport/AutoMovieArchetypeSki";

/** An alpine ski lying flat on the snow, its tip toward `-Z`. */
export function createSkiArchetype(
  params: AutoMovieArchetypeSki.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSki.Affordance,
  AutoMovieArchetypeSki.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSki.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSki.Dimension>(
      "ski",
      AutoMovieArchetypeSki.UNITS,
      seed,
      params,
    );
  const length: ICreateLength = draw.model<AutoMovieArchetypeSki.Length>(
    "size",
    params.size,
    AutoMovieArchetypeSki.LENGTHS,
  );
  const d: Partial<Record<AutoMovieArchetypeSki.Dimension, number>> = {
    ...draw.dimensions(AutoMovieArchetypeSki.BANDS),
    ...length.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSki.Affordance,
    AutoMovieArchetypeSki.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: `ski ${length.name}`,
    draw,
  });
  const half: number = d.length! / 2;
  const thick: number = d.thickness!;
  const contactWidth: number = (WIDTH.waist + WIDTH.tail) / 2;
  const contactLength: number = 2 * Math.min(STANCE, half - STANCE);
  builder.box(
    "forebody",
    AutoMovieEngineVector3.create((WIDTH.tip + WIDTH.waist) / 2, thick, half),
    AutoMovieEngineVector3.create(0, thick / 2, -half / 2),
    { color: "#d6202b" },
  );
  builder.box(
    "afterbody",
    AutoMovieEngineVector3.create(contactWidth, thick, half),
    AutoMovieEngineVector3.create(0, thick / 2, half / 2),
    { color: "#d6202b" },
  );
  builder.affordance({
    id: "stance",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, thick, STANCE),
    ),
    extent: null,
    width: WIDTH.waist,
  });
  builder.affordance({
    id: "base",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, STANCE),
    ),
    extent: null,
    width: contactWidth,
    depth: contactLength,
  });
  for (const [id, sign] of [
    ["leftEdge", 1],
    ["rightEdge", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create((sign * contactWidth) / 2, 0, STANCE),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, -sign),
      ),
      extent: null,
      length: contactLength,
    });
  return builder.build(d.mass!);
}

interface ICreateLength {
  name: AutoMovieArchetypeSki.Length | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeSki.Dimension, number>>>;
}

/*
 * The shape's widths, metres: LINE Blend's 129 mm tip, 98 mm waist and 120 mm
 * tail.
 */
const WIDTH: Readonly<IWidth> = {
  tip: 0.129,
  waist: 0.098,
  tail: 0.12,
};

/*
 * How far the stance lies behind the ski's centre, metres: LINE Blend's 20 mm.
 */
const STANCE: number = 0.02;

interface IWidth {
  tip: number;
  waist: number;
  tail: number;
}
