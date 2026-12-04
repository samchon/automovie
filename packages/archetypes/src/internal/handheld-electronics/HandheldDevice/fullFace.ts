import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { FaceContact } from "./FaceContact";
import type { FullFaceKind } from "./FullFaceKind";
import type { IParams } from "./IParams";
import type { FaceAndGrip } from "./FaceAndGrip";
import type { Dimension } from "./Dimension";
import { draw } from "./draw";
import { caseBody } from "./caseBody";
import { front } from "./front";

/**
 * Build a rectangular tablet or radio with a rear grip and front face.
 *
 * @param kind Catalogue kind, `tablet` or `walkieTalkie`.
 * @param name Displayed name of the device.
 * @param params Optional scene ID and the selected catalogue model.
 * @param seed Numeric seed for an omitted model.
 * @param face Use `screen` for tablets and `speaker` for radios.
 * @returns The slab and both named contact frames.
 */
export function fullFace<Face extends FaceContact>(
  kind: FullFaceKind,
  name: string,
  params: Omit<IParams, "kind">,
  seed: number | undefined,
  face: Face,
): AutoMovieArchetype<FaceAndGrip<Face>, Dimension> {
  const { builder, size }: ReturnType<typeof draw<FaceAndGrip<Face>>> = draw<
    FaceAndGrip<Face>
  >(kind, name, params, seed);
  const { width, height, thickness: depth }: Record<Dimension, number> = size;
  caseBody(builder, width, height, depth);
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: depth,
    length: height,
  });
  builder.affordance({
    id: face,
    kind: "surface",
    direction: "normal",
    frame: front(height / 2, depth),
    extent: null,
    width,
    depth: height,
  });
  return builder.build(size.mass);
}
