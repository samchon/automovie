import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { drawStickBuild } from "./drawStickBuild";
import { contactsStickBuild } from "./contactsStickBuild";
import { AutoMovieArchetypeFieldHockeyStick } from "../../sport/AutoMovieArchetypeFieldHockeyStick";

/** A field hockey stick with a flat head face and round shaft grip. */
export function createFieldHockeyStickArchetype(
  params: AutoMovieArchetypeFieldHockeyStick.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  AutoMovieArchetypeFieldHockeyStick.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof drawStickBuild<AutoMovieArchetypeFieldHockeyStick.Affordance>
  > = drawStickBuild("fieldHockey", params, seed);
  const length: number = d.length!;
  const head: number = d.head!;
  const width: number = d.width!;

  const color: string = "#2b5797";
  const toeDepth: number = width / 2;
  builder.box(
    "head",
    AutoMovieEngineVector3.create(TOE, toeDepth, width),
    AutoMovieEngineVector3.create(TOE / 4, toeDepth / 2, 0),
    {
      color,
    },
  );
  builder.box(
    "toe",
    AutoMovieEngineVector3.create(toeDepth, head / 2, width),
    AutoMovieEngineVector3.create((3 * TOE) / 4 - toeDepth / 2, head / 4, 0),
    {
      color,
    },
  );
  builder.rod(
    "heel",
    width / 2,
    AutoMovieEngineVector3.create(0, toeDepth, 0),
    AutoMovieEngineVector3.create(0, head, 0),
    {
      color,
    },
  );
  builder.rod(
    "shaft",
    width / 2,
    AutoMovieEngineVector3.create(0, head, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    {
      color,
    },
  );
  const face: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    TOE / 4,
    toeDepth / 2,
    width / 2,
  );
  contactsStickBuild(builder, length, head, face, TOE, "round", width);
  return builder.build(d.mass!);
}

/**
 * The retained field hockey toe length along X, metres. A shape estimate.
 */
const TOE: number = 0.1;
