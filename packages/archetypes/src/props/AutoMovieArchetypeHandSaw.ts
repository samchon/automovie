import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type HandToolDraw } from "./internal/HandToolDraw";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTool } from "./AutoMovieArchetypeTool";

/** Constructs a hand-saw proxy with a heel grip and a full-length tooth edge. */
export namespace AutoMovieArchetypeHandSaw {
  /**
   * Build a hand saw with its blade running along model `+Y`.
   *
   * The heel `grip` faces `+X`. Its handle axis lies across the line to the
   * teeth. The straight tooth ledge faces `+Z`. Two heel cheeks join the
   * transverse handle to the blade root.
   *
   * @param params Optional ID, finite overall and blade length, grip diameter
   *   and mass in their bands. The ID defaults to `tool`.
   * @param seed Numeric seed for omitted values. Omit it for 0.615 metres
   *   overall, a 0.525 metre blade and a 0.035 metre grip diameter.
   * @returns The saw's heel grasp and tooth ledge.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      HandToolDraw.IParams,
      "id" | "length" | "gripDiameter" | "mass" | "blade"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHandSaw.Affordance,
    AutoMovieArchetypeHandSaw.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof HandToolDraw.prepare<AutoMovieArchetypeHandSaw.Affordance>
    > = HandToolDraw.prepare<AutoMovieArchetypeHandSaw.Affordance>(
      "saw",
      params,
      seed,
    );
    const length: number = d.length!;
    const radius: number = d.gripDiameter! / 2;

    const handle: number = length - d.blade!;
    // A saw's grip runs across its heel, square to the line from the grip to
    // the tooth line's middle (the hang), so the fist thrusts along that line.
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      handle / 2,
      0,
    );
    const toTeeth: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.create(
        0,
        handle + d.blade! / 2,
        AutoMovieArchetypeTool.BLADE_DEPTH / 2,
      ),
      centre,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.create(0, -toTeeth.z, toTeeth.y),
    );
    builder.rod(
      "handle",
      radius,
      AutoMovieEngineVector3.subtract(
        centre,
        AutoMovieEngineVector3.scale(across, AutoMovieArchetypeTool.GRIP / 2),
      ),
      AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(across, AutoMovieArchetypeTool.GRIP / 2),
      ),
      { color: "#8a5a35" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.scale(across, -1),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * radius,
      length: AutoMovieArchetypeTool.GRIP,
    });

    builder.box(
      "blade",
      AutoMovieEngineVector3.create(
        0.001,
        d.blade!,
        AutoMovieArchetypeTool.BLADE_DEPTH,
      ),
      AutoMovieEngineVector3.create(0, handle + d.blade! / 2, 0),
      { color: "#b9bcc0", density: 11 },
    );
    // The heel cheeks close the rigid loop between the grip and the blade root.
    const heelRadius: number = radius / 2;
    const heelReach: number = AutoMovieArchetypeTool.GRIP / 2 - radius;
    for (const [part, side] of [
      ["heelFront", 1],
      ["heelBack", -1],
    ] as const)
      builder.rod(
        part,
        heelRadius,
        AutoMovieEngineVector3.addScaled(centre, across, side * heelReach),
        AutoMovieEngineVector3.create(
          0,
          handle + heelRadius,
          (side * AutoMovieArchetypeTool.BLADE_DEPTH) / 3,
        ),
        { color: "#8a5a35" },
      );
    builder.affordance({
      id: "face",
      kind: "ledge",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          handle + d.blade! / 2,
          AutoMovieArchetypeTool.BLADE_DEPTH / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      length: d.blade!,
    });
    return builder.build(d.mass!);
  }

  /** Power `grip` across the heel and positive-Z tooth ledge as `face`. */
  export type Affordance = "face" | "grip";

  /**
   * Overall and blade lengths along Y, and grip diameter in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "blade" | "gripDiameter" | "length" | "mass";
}
