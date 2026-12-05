import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { drawStickBuild } from "./drawStickBuild";
import { contactsStickBuild } from "./contactsStickBuild";
import { AutoMovieArchetypeCricketBat } from "../../sport/AutoMovieArchetypeCricketBat";

/** A cricket bat with a flat blade and two-hand handle grip. */
export function createCricketBatArchetype(
  params: AutoMovieArchetypeCricketBat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCricketBat.Affordance,
  AutoMovieArchetypeCricketBat.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof drawStickBuild<AutoMovieArchetypeCricketBat.Affordance>
  > = drawStickBuild("cricketBat", params, seed);
  const length: number = d.length!;
  const head: number = d.head!;
  const width: number = d.width!;
  const depth: number = d.depth!;

  builder.box(
    "blade",
    AutoMovieEngineVector3.create(width, head, depth),
    AutoMovieEngineVector3.create(0, head / 2, 0),
    {
      color: "#e8d3a1",
    },
  );
  builder.rod(
    "handle",
    HANDLE / 2,
    AutoMovieEngineVector3.create(0, head, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    {
      color: "#1d1d1d",
    },
  );
  const face: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    head / 2,
    depth / 2,
  );
  const faceWidth: number = width;
  contactsStickBuild(builder, length, head, face, faceWidth, "round");
  return builder.build(d.mass!);
}

/**
 * The retained cricket handle diameter, metres. A shape estimate.
 */
const HANDLE: number = 0.035;
