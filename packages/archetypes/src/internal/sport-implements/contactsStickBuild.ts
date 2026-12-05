import "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";
import { StickBuildData } from "./StickBuildData";

import type { StickBuildContactsSymmetry } from "./StickBuildContactsSymmetry";

/**
 * Declare the two-hand grip and a named playing face from the constructed
 * stick dimensions.
 * Parameter builder: The stick builder that receives the two contacts.
 * Parameter length: The total profile length along local Y, in metres.
 * Parameter head: The height of the head measured from the floor, in metres.
 * Parameter face: A point on the model's local playing face, in metres.
 * Parameter faceWidth: The width of the playing face along X, in metres.
 * Parameter symmetry: The grip symmetry from the shaft's section.
 * Parameter aperture: The measured grasp aperture in metres when the profile
 * gives one.
 */
export function contactsStickBuild(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStick.Affordance,
    AutoMovieArchetypeStick.Dimension
  >,
  length: number,
  head: number,
  face: IAutoMovieVector3,
  faceWidth: number,
  symmetry: StickBuildContactsSymmetry,
  aperture?: number,
): void {
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: symmetry,
    frame: AutoMovieArchetypeFrame.facing(
      StickBuildData.v(0, (length + head) / 2, 0),
      StickBuildData.v(0, 0, 1),
      StickBuildData.v(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    ...(aperture === undefined ? {} : { aperture }),
    length: length - head,
  });
  builder.affordance({
    id: "blade",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      face,
      StickBuildData.v(0, 0, 1),
      StickBuildData.v(1, 0, 0),
    ),
    extent: null,
    width: faceWidth,
    depth: head,
  });
}
