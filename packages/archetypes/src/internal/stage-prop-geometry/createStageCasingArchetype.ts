import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStageCasing } from "../../weapons/AutoMovieArchetypeStageCasing";
import { STAGE_CASING } from "./STAGE_CASING";

/** An inert spent rifle casing for the screen. */
export function createStageCasingArchetype(
  params: AutoMovieArchetypeStageCasing.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeStageCasing.Affordance,
  AutoMovieArchetypeStageCasing.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageCasing.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "stageCasing",
      { length: "m", diameter: "m", mass: "kg" },
      undefined,
    );
  draw.derive("length", STAGE_CASING.length);
  draw.derive("diameter", STAGE_CASING.rim);
  draw.derive("mass", STAGE_CASING.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageCasing.Affordance,
    AutoMovieArchetypeStageCasing.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "stageCasing",
    name: "spent .30-06 casing",

    // The material table has no brass; steel is the nearest metal for its
    // surface pairing, and the mass is the case's own, set at build.
    material: "steel",
    draw,
  });
  const rim: number = 0.0012;
  const body: number = STAGE_CASING.length - STAGE_CASING.neckLength;
  builder.rod(
    "rim",
    STAGE_CASING.rim / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, rim, 0),
    {
      color: "#b8913a",
    },
  );
  builder.rod(
    "body",
    STAGE_CASING.base / 2,
    AutoMovieEngineVector3.create(0, rim, 0),
    AutoMovieEngineVector3.create(0, body, 0),
    {
      color: "#c9a24a",
    },
  );
  builder.rod(
    "neck",
    STAGE_CASING.neck / 2,
    AutoMovieEngineVector3.create(0, body, 0),
    AutoMovieEngineVector3.create(0, STAGE_CASING.length, 0),
    {
      color: "#c9a24a",
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, body / 2, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "precision",
    aperture: STAGE_CASING.base,
    length: body - rim,
  });
  builder.affordance({
    id: "mouth",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, STAGE_CASING.length, 0),
    ),
    extent: null,
  });
  return builder.build(STAGE_CASING.mass);
}
