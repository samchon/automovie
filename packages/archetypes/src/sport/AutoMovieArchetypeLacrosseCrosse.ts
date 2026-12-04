import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";
import { StickBuild } from "../internal/sport-implements/StickBuild";

/** Public operations for Auto Movie Archetype Lacrosse Crosse. */
export namespace AutoMovieArchetypeLacrosseCrosse {
  /**
   * A lacrosse crosse with a mesh pocket, scoop and shaft grip.
   *
   * The head lies at the bottom, its face toward +Z. The pocket rests behind
   * the head and the scoop marks its front edge.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed The seed for free dimensions. The band midpoints apply without
   *   a seed.
   * @returns The model with its named contacts in its local frame.
   * @throws {AutoMovieArchetypeRefusal} When a supplied dimension or choice
   *   cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeLacrosseCrosse.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLacrosseCrosse.Affordance,
    AutoMovieArchetypeLacrosseCrosse.Dimension
  > {
    const {
    builder,
    d,
  }: ReturnType<
    typeof StickBuild.draw<AutoMovieArchetypeLacrosseCrosse.Affordance>
  > = StickBuild.draw("lacrosse", params, seed);
    const length: number = d.length!;
    const head: number = d.head!;
    const width: number = d.width!;
    const depth: number = d.depth!;

    const section: number = 0.007;
    const pocketDepth: number = 0.045;
    const net: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      head / 2,
      -pocketDepth,
    );
    function rim(step: number): IAutoMovieVector3 {
      const angle: number = (2 * Math.PI * step) / 12;
      return AutoMovieEngineVector3.create(
        (width / 2 + section) * Math.sin(angle),
        section + ((head - section) * (1 + Math.cos(angle))) / 2,
        0,
      );
    }
    builder.rod(
      "shaft",
      depth / 2,
      AutoMovieEngineVector3.create(0, head, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color: "#28323d",
      },
    );
    for (let step: number = 0; step < 12; ++step) {
      builder.rod(`rim-${step}`, section, rim(step), rim(step + 1), {
        color: "#d2d2cb",
      });
      if (step % 2 === 0)
      builder.rod(`mesh-${step}`, 0.0015, rim(step), net, {
        color: "#aeb2b0",
      });
    }
  // A nominal Sixes ball has about a 32 mm radius and an origin at
  // its bottom. Its centre sits inside the pocket behind the face.
    builder.affordance({
      id: "pocket",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, head / 2 - 0.032, -0.018),
      ),
      extent: null,
    });
    builder.affordance({
      id: "scoop",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, section, section),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width,
      depth: section * 2,
    });
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      head / 2,
      0,
    );
    const faceWidth: number = width;
    StickBuild.contacts(builder, length, head, face, faceWidth, "round", depth);
    return builder.build(d.mass!);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "head" | "length" | "mass" | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the head's centre in the plane of its rim, its `+Y` out of the
   *   head's face along `+Z` and its `+X` across the head. The contact is the
   *   head's width across and its length (`head`) deep.
   * - `grip`: the whole round shaft above the head, held by both hands. Its frame
   *   sits on the shaft's axis at the shaft's middle, with `+X` up the shaft
   *   and `+Y` toward `+Z`. The hands close round the shaft's diameter
   *   (`depth`), and any turn about it is the same grasp.
   * - `pocket`: where a carried ball rests in the mesh, an unrotated frame 18 mm
   *   behind the rim and 32 mm below the head's middle. A ball of 32 mm radius
   *   whose origin is its bottom, set on this frame, has its centre at the
   *   head's middle inside the pocket.
   * - `scoop`: the rim's lowest point at the head's front edge, which scoops a
   *   ball off the ground. Its `+Y` points along `+Z` and its `+X` across the
   *   head; the contact is the head's width across and 14 mm deep.
   */
  export type Affordance = "blade" | "grip" | "pocket" | "scoop";

  /** The identifier and overrides available within this profile. */
  export type IParams = Pick<
    AutoMovieArchetypeStick.IParams,
    "id" | "length" | "head" | "width" | "depth" | "mass"
  >;
}
