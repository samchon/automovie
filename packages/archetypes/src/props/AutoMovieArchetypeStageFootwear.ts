import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { StageFootwearRecipe } from "./internal/StageFootwearRecipe";

/** Public operations for Auto Movie Archetype Stage Footwear. */
export namespace AutoMovieArchetypeStageFootwear {
  /**
   * An open-footwear stage prop with a clear upper cavity.
   *
   * The model sits on its sole, with +Z toward the toe. It has an independent
   * rear pull grip, a grip on either side of the heel counter (`heelLeft` on
   * its +X side, `heelRight` on its -X side), a rectangular foot opening and a
   * heel seat inside the sole.
   *
   * @param params The form, model identity, and any fixed clearance in metres.
   * @param seed Selects dimensions left unbound by the author.
   * @returns The shaped footwear and its five actor-facing contacts.
   * @throws {AutoMovieArchetypeRefusal} For an unavailable form or an
   *   out-of-band size.
   */
  export function create(
    params: AutoMovieArchetypeStageFootwear.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageFootwear.Affordance,
    AutoMovieArchetypeStageFootwear.Dimension
  > {
    const kind: AutoMovieArchetypeStageFootwear.Kind = params.kind;
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageFootwear.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "stageFootwear",
        { length: "m", width: "m", height: "m" },
        seed,
        params,
      );
    const {
      length,
      width,
      height,
    }: Record<AutoMovieArchetypeStageFootwear.Dimension, number> =
      draw.dimensions(BANDS);
    const profile: (typeof PROFILES)[AutoMovieArchetypeStageFootwear.Kind] =
      PROFILES[kind];
    const wall: number = profile.thickness;
    const half: number = length / 2;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeStageFootwear.Affordance,
      AutoMovieArchetypeStageFootwear.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: kind === "shoe" ? "stage slip-on shoe" : "stage ankle sock",
      material: "composite",
      acoustic: "soft",
      draw,
    });
    const outerWidth: number = width + 2 * wall;
    const outerLength: number = length + 2 * wall;
    const color: AutoMovieArchetypeBuilder.IOptions = { color: profile.tint };
    const center: number = wall + height / 2;
    builder.box(
      "sole",
      AutoMovieEngineVector3.create(outerWidth, wall, outerLength),
      AutoMovieEngineVector3.create(0, wall / 2, 0),
      color,
    );
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const)
      builder.box(
        side + "-upper",
        AutoMovieEngineVector3.create(wall, height, outerLength),
        AutoMovieEngineVector3.create((sign * (width + wall)) / 2, center, 0),
        color,
      );
    for (const [side, sign] of [
      ["toe", 1],
      ["heel", -1],
    ] as const)
      builder.box(
        side,
        AutoMovieEngineVector3.create(width, height, wall),
        AutoMovieEngineVector3.create(0, center, sign * (half + wall / 2)),
        color,
      );
    const pullY: number = wall + height + 0.07;
    const pullZ: number = -half - wall - 0.017;
    for (const [name, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const)
      builder.rod(
        name + "-pull-stay",
        0.006,
        AutoMovieEngineVector3.create(sign * 0.03, center, -half - wall / 2),
        AutoMovieEngineVector3.create(sign * 0.03, pullY, pullZ),
        color,
      );
    builder.rod(
      "pull",
      0.013,
      AutoMovieEngineVector3.create(-0.03, pullY, pullZ),
      AutoMovieEngineVector3.create(0.03, pullY, pullZ),
      {
        color: "#eaaf54",
      },
    );
    builder.affordance({
      id: "hold",
      kind: "handle",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, pullY, pullZ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      symmetry: "round",
      aperture: 0.026,
      length: 0.06,
    });
    // The heel counter's sides, where a hand beside the heel pinches the wall
    // at its rim above the heel seat to pull the footwear on or off: the palm
    // on the wall's outer face, the fingers toward the heel.
    for (const [id, sign] of [
      ["heelLeft", 1],
      ["heelRight", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "handle",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(
            (sign * (width + wall)) / 2,
            wall + height,
            -half + HEEL_SEAT,
          ),
          AutoMovieEngineVector3.create(sign, 0, 0),
          AutoMovieEngineVector3.create(0, -1, 0),
        ),
        extent: null,
        grip: "precision",
        aperture: wall,
      });
    builder.affordance({
      id: "opening",
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, wall + height, half),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      width,
      height: length,
      extent: null,
    });
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, wall, -half + HEEL_SEAT),
      ),
      extent: null,
    });
    return builder.build(profile.mass);
  }

  /** The fixed profile identifiers. */
  export const KINDS = StageFootwearRecipe.KINDS;

  /** The selected coarse footwear form. */
  export type Kind = "shoe" | "sock";

  /**
   * The affordance ids. The footwear sits on its sole with the toe toward `+Z`:
   *
   * - `hold`: the pull loop behind the heel, 7 cm above the upper, a 6 cm handle
   *   a hand holds in a power grip round its 26 mm, with `+X` along `X` and
   *   `+Y` pointing back along `-Z`; any turn about it is the same grasp.
   * - `heelLeft`, `heelRight`: the heel counter's rim on `+X` and `-X`, 15 mm
   *   ahead of the heel wall, handles a hand pinches in a precision grip across
   *   the wall to pull the footwear on or off. Each `+Y` points out from the
   *   foot and `+X` points down along the wall, orienting the fingers of the
   *   corresponding hand toward the heel.
   * - `opening`: the open top, an aperture framed at its toe end at the upper's
   *   rim with `+Y` pointing back toward the heel, the clear `width` across and
   *   the clear `length` long, through which the foot goes in.
   * - `wear`: the heel seat on top of the sole, 15 mm ahead of the heel wall, an
   *   unrotated socket where the wearer's heel rests.
   */
  export type Affordance =
    | "hold"
    | "heelLeft"
    | "heelRight"
    | "opening"
    | "wear";

  /** Metres of cavity length, width and height. */
  export type Dimension = "length" | "width" | "height";

  /** Input constraints and optional model identity. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The shape rendered by the scene. */
    kind: Kind;
    /** A stable scene identity. */
    id?: string;
  }
}

/*
 * Authored internal coarse footwear sizes in metres.
 */
const BANDS: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.21,
    0.36,
    "Clear length of the coarse footwear proxy",
    true,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.1,
    0.17,
    "Clear standing foot opening of the coarse proxy",
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.035,
    0.085,
    "Coarse footwear wall height above the sole",
    true,
  ),
};

/*
 * One kind's wall thickness in metres, colour and mass in kilograms.
 */
interface IFootwearProfile {
  /*
   * The upper's wall thickness, metres.
   */
  thickness: number;

  /*
   * The drawn colour.
   */
  tint: string;

  /*
   * The mass, kilograms.
   */
  mass: number;
}

/*
 * How far the heel seat lies ahead of the heel wall's inner face, metres: the
 * wear socket and the heel counter's side grips sit on this line.
 */
const HEEL_SEAT: number = 0.015;

/*
 * The coarse shoe and the thinner soft-looking sock are the same geometric
 * family.
 */
const PROFILES: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Kind, IFootwearProfile>
> = {
  shoe: { thickness: 0.012, tint: "#375d88", mass: 0.24 },
  sock: { thickness: 0.004, tint: "#a4645c", mass: 0.04 },
};
