import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";

/** Constructs the jump rope handle archetype from its recipe. */
export namespace AutoMovieArchetypeJumpRopeHandle {
  /**
   * Build one skipping-rope handle in its mounting frame.
   *
   * The grip is centred at the origin and the barrel runs along local Z. The
   * `cordSocket` lies at the positive Z tip with its frame's +Y pointing out of
   * the end. Pass `dimensions.handleLength` in metres to the rope-skip sampler
   * when posing two matching handles.
   *
   * @param params The measured handle family, optional grip diameter in metres,
   *   and the model's scene id.
   * @param seed Draws the handle family when omitted from params. Without a
   *   seed the default is SR-1.
   * @returns The independent handle with `grip` and `cordSocket` affordances.
   * @throws {AutoMovieArchetypeRefusal} For an unknown handle family or a grip
   *   diameter outside the rope's measured band.
   */
  export function create(
    params: Pick<
      AutoMovieArchetypeJumpRope.IParams,
      "handle" | "id" | "gripDiameter"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<"grip" | "cordSocket", Dimension> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "jumpRopeHandle",
        AutoMovieArchetypeJumpRope.UNITS,
        seed,
        params,
      );
    const handle: AutoMovieArchetypeDrawSession.IModel<
      AutoMovieArchetypeJumpRope.Handle,
      Dimension
    > = draw.model("handle", params.handle, AutoMovieArchetypeJumpRope.HANDLES);
    const length: number = handle.figures.handleLength!;
    const { gripDiameter } = draw.dimensions({
      gripDiameter: AutoMovieArchetypeJumpRope.BANDS.gripDiameter,
    });

    // Allocate the provisional whole-rope midpoint equally to its two handles.
    const { minimum, maximum } = AutoMovieArchetypeJumpRope.BANDS.mass;
    const mass: number = draw.derive("mass", (minimum + maximum) / 4);
    const builder: AutoMovieArchetypeBuilder<"grip" | "cordSocket", Dimension> =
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
}

/**
 * The recorded length and diameter in metres and the provisional mass in
 * kilograms.
 */
type Dimension = "handleLength" | "gripDiameter" | "mass";
