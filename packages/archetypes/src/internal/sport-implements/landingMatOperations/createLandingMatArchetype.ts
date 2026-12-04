import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeLandingMat } from "../../../sport/AutoMovieArchetypeLandingMat";

/** A landing mat: the foam bed a high jumper or a pole vaulter comes down on. */
export function createLandingMatArchetype(
  params: AutoMovieArchetypeLandingMat.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLandingMat.Affordance,
  AutoMovieArchetypeLandingMat.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeLandingMat.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLandingMat.Dimension>(
      "landingMat",
      AutoMovieArchetypeLandingMat.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeLandingMat.Kind = params.kind;
  const layout: ICreateLayout =
    draw.model<AutoMovieArchetypeLandingMat.Layout>(
      "layout",
      params.layout,
      AutoMovieArchetypeLandingMat.LAYOUTS[kind],
    );
  const d: Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeLandingMat.BANDS[kind],
      AutoMovieArchetypeLandingMat.BANDS,
    ),
    ...layout.figures,
  };
  const length: number = d.length!;
  const width: number = d.width!;
  const height: number = d.height!;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLandingMat.Affordance,
    AutoMovieArchetypeLandingMat.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "soft",
    id: params.id,
    name:
      kind === "highJump" ? "high jump mat" : `pole vault mat ${layout.name}`,
    draw,
  });
  builder.box(
    "bed",
    AutoMovieEngineVector3.create(width, height, length),
    AutoMovieEngineVector3.create(0, height / 2, 0),
    { color: "#2f5d9e" },
  );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  return builder.build(d.mass!);
}

interface ICreateLayout {
  name: AutoMovieArchetypeLandingMat.Layout | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>
  >;
}
