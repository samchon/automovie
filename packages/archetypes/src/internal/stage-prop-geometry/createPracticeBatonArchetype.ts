import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { drawClubBuild } from "./drawClubBuild";
import { contactsClubBuild } from "./contactsClubBuild";

import { AutoMovieArchetypePracticeBaton } from "../../weapons/AutoMovieArchetypePracticeBaton";

/** An inert straight practice baton for film staging. */
export function createPracticeBatonArchetype(
  params: AutoMovieArchetypePracticeBaton.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePracticeBaton.Affordance,
  AutoMovieArchetypePracticeBaton.Dimension
> {
  const { builder, d }: ReturnType<typeof drawClubBuild> = drawClubBuild(
    "baton",
    params,
    seed,
    "baton",
    "plastic",
  );
  const length: number = d.length!;
  const thick: number = d.diameter! / 2;

  builder.rod(
    "shaft",
    thick,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    { color: "#2c2f33" },
  );
  contactsClubBuild(builder, length, thick, thick, 0.08, 0.12, "power");
  return builder.build(d.mass!);
}
