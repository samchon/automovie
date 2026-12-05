import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";

import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";

/** Build one skipping-rope handle in its mounting frame. */
export function createJumpRopeHandleArchetype(
  params: Pick<
    AutoMovieArchetypeJumpRope.IParams,
    "handle" | "id" | "gripDiameter"
  > = {},
  seed?: number,
): AutoMovieArchetype<"grip" | "cordSocket", JumpRopeHandleDimension> {
  const draw: AutoMovieArchetypeDrawSession<JumpRopeHandleDimension> =
    new AutoMovieArchetypeDrawSession<JumpRopeHandleDimension>(
      "jumpRopeHandle",
      AutoMovieArchetypeJumpRope.UNITS,
      seed,
      params,
    );
  const handle: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeJumpRope.Handle,
    JumpRopeHandleDimension
  > = draw.model("handle", params.handle, AutoMovieArchetypeJumpRope.HANDLES);
  const length: number = handle.figures.handleLength!;
  const { gripDiameter } = draw.dimensions({
    gripDiameter: AutoMovieArchetypeJumpRope.BANDS.gripDiameter,
  });

  // Allocate the provisional whole-rope midpoint equally to its two handles.
  const { minimum, maximum } = AutoMovieArchetypeJumpRope.BANDS.mass;
  const mass: number = draw.derive("mass", (minimum + maximum) / 4);
  const builder: AutoMovieArchetypeBuilder<"grip" | "cordSocket", JumpRopeHandleDimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: `skipping rope handle ${handle.name}`,
      draw,
    });
  const tip: ReturnType<typeof AutoMovieEngineVector3.create> =
    AutoMovieEngineVector3.create(0, 0, length / 2);
  builder.rod(
    "barrel",
    gripDiameter / 2,
    AutoMovieEngineVector3.create(0, 0, -length / 2),
    tip,
    {
      color: "#2c2f33",
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: gripDiameter,
    length,
  });
  builder.affordance({
    id: "cordSocket",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      tip,
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(mass);
}
