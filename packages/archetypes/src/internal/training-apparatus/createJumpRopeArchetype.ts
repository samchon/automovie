import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";
import type { IJumpRopeCable } from "./IJumpRopeCable";
import type { IJumpRopeHandle } from "./IJumpRopeHandle";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import { JUMP_ROPE_CABLES } from "./JUMP_ROPE_CABLES";
import { JUMP_ROPE_CORD } from "./JUMP_ROPE_CORD";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";

/** A skipping rope:two handles joined by a cord, laid straight on the floor. */
export function createJumpRopeArchetype(
  params: AutoMovieArchetypeJumpRope.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeJumpRope.Affordance,
  AutoMovieArchetypeJumpRope.Dimension
> {
  const errors: AutoMovieArchetypeRefusal[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeJumpRope.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeJumpRope.Dimension>(
      "jumpRope",
      JUMP_ROPE_UNITS,
      seed,
      params,
      errors,
    );
  // Each of Rogue's lists, given or picked whole.
  const cable: IJumpRopeCable = draw.model(
    "cable",
    params.cable,
    JUMP_ROPE_CABLES,
  );
  const handle: IJumpRopeHandle = draw.model(
    "handle",
    params.handle,
    JUMP_ROPE_HANDLES,
  );
  const d: Record<AutoMovieArchetypeJumpRope.Dimension, number> = {
    ...draw.dimensions(JUMP_ROPE_BANDS),
    length: cable.figures.length,
    handleLength: handle.figures.handleLength,
  };
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeJumpRope.Affordance,
    AutoMovieArchetypeJumpRope.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: `skipping rope ${handle.name}, ${cable.name} cable`,
    draw,
  });
  const r: number = d.gripDiameter / 2;
  const inner: number = d.length / 2;
  const end: number = inner + d.handleLength;
  builder.rod(
    "cord",
    JUMP_ROPE_CORD / 2,
    AutoMovieEngineVector3.create(-inner, r, 0),
    AutoMovieEngineVector3.create(inner, r, 0),
    {
      color: "#d4a017",
    },
  );
  for (const [id, part, sign] of [
    ["leftGrip", "leftHandle", 1],
    ["rightGrip", "rightHandle", -1],
  ] as const) {
    builder.rod(
      part,
      r,
      AutoMovieEngineVector3.create(sign * inner, r, 0),
      AutoMovieEngineVector3.create(sign * end, r, 0),
      {
        color: "#2c2f33",
      },
    );
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create((sign * (inner + end)) / 2, r, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDiameter,
      length: d.handleLength,
    });
  }
  return { success: true, value: builder.build(d.mass) };
}
