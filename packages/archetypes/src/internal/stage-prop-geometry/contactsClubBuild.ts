import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";

import type { ClubBuildContactsGrip } from "./ClubBuildContactsGrip";
import { CLUB_BUILD_SWEET } from "./CLUB_BUILD_SWEET";

/**
 * Attach the original grip and facing surface in the built model frame.
 * Parameter builder: The builder that receives the saved prop's contacts.
 * Parameter length: The model's full length along local Y, in metres.
 * Parameter thick: The radius at its scene-contact surface, in metres.
 * Parameter held: The model radius at the grip, in metres.
 * Parameter middle: The grip midpoint along local Y, in metres.
 * Parameter span: The extent of the grip along local Y, in metres.
 * Parameter grip: The grip convention used by the stored prop shape.
 */
export function contactsClubBuild(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeClub.Affordance,
    AutoMovieArchetypeClub.Dimension
  >,
  length: number,
  thick: number,
  held: number,
  middle: number,
  span: number,
  grip: ClubBuildContactsGrip,
): void {
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, middle, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: grip,
    aperture: 2 * held,
    length: span,
  });
  builder.affordance({
    id: "strike",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, length - CLUB_BUILD_SWEET, thick),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
