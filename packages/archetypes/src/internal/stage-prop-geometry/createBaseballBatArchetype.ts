import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as ClubBuild from "./ClubBuild";

import { AutoMovieArchetypeBaseballBat } from "../../sport/AutoMovieArchetypeBaseballBat";

/** A wooden baseball bat with its own grip and barrel contact. */
export function createBaseballBatArchetype(
  params: AutoMovieArchetypeBaseballBat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBaseballBat.Affordance,
  AutoMovieArchetypeBaseballBat.Dimension
> {
  const { builder, d }: ReturnType<typeof ClubBuild.draw> = ClubBuild.draw(
    "bat",
    params,
    seed,
    "baseball bat",
    "wood",
  );
  const length: number = d.length!;
  const thick: number = d.diameter! / 2;

  const wood: string = "#c9a36b";
  function rod(id: string, radius: number, from: number, to: number): void {
    builder.rod(
      id,
      radius,
      AutoMovieEngineVector3.create(0, from, 0),
      AutoMovieEngineVector3.create(0, to, 0),
      {
        color: wood,
      },
    );
  }

  const slim: number = d.handleDiameter! / 2;
  const handle: number = 0.3 * length;
  const barrel: number = length - ClubBuild.BARREL;
  const step: number = (barrel - handle) / 3;
  rod("knob", ClubBuild.KNOB / 2, 0, ClubBuild.KNOB_LENGTH);
  rod("handle", slim, ClubBuild.KNOB_LENGTH, handle);
  for (let k: number = 0; k < 3; k++)
    rod(
      `taper-${k + 1}`,
      slim + ((thick - slim) * (k + 1)) / 4,
      handle + k * step,
      handle + (k + 1) * step,
    );
  rod("barrel", thick, barrel, length);

  // The grasp begins at the top of the knob and ends before the first taper step.
  const span: number = Math.min(
    ClubBuild.HANDS,
    handle - ClubBuild.KNOB_LENGTH,
  );
  const middle: number = ClubBuild.KNOB_LENGTH + span / 2;
  ClubBuild.contacts(builder, length, thick, slim, middle, span, "two-hand");
  return builder.build(d.mass!);
}
