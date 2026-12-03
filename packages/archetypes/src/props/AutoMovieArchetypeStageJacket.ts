import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Public operations for Auto Movie Archetype Stage Jacket. */
export namespace AutoMovieArchetypeStageJacket {
  /**
   * An open-front short-sleeve stage jacket with two hollow sleeve passages.
   *
   * The model's origin is at the middle of the upper back. Positive Y points up
   * and positive Z faces forward. Each sleeve's opening faces up in model space
   * and fits around the wearer's upper arm. One visible zipper pull travels
   * along the placket from its lower stop toward the neck.
   *
   * @param params An optional identity and authored dimensions in metres.
   * @param seed Selects dimensions left unbound by the author.
   * @returns A model with separate front and back collar holds, wear, sleeve,
   *   exit and closure contacts.
   * @throws {AutoMovieArchetypeRefusal} When an authored dimension is outside
   *   its band.
   */
  export function create(
    params: AutoMovieArchetypeStageJacket.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageJacket.Affordance,
    AutoMovieArchetypeStageJacket.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageJacket.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "stageJacket",
        {
          width: "m",
          depth: "m",
          length: "m",
          sleeveWidth: "m",
          sleeveLength: "m",
          zipTravel: "m",
        },
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeStageJacket.Dimension, number> =
      draw.dimensions(BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeStageJacket.Affordance,
      AutoMovieArchetypeStageJacket.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "short-sleeve stage jacket",
      material: "composite",
      acoustic: "soft",
      draw,
    });
    const cloth: AutoMovieArchetypeBuilder.IOptions = { color: "#437b89" };
    const seam: AutoMovieArchetypeBuilder.IOptions = { color: "#30616e" };

    // Separate back and front panels leave space for the body and a front opening.
    const half: number = d.width / 2;
    const front: number = d.depth / 2 + WALL;
    const back: number = front + 0.11;
    const panelWidth: number = d.width * 0.42;
    const bottom: number = -d.length;
    const panelTop: number = -d.sleeveLength;
    const panelLength: number = panelTop - bottom;
    const panelCenter: number = (bottom + panelTop) / 2;
    builder.box(
      "back",
      AutoMovieEngineVector3.create(d.width, panelLength, WALL),
      AutoMovieEngineVector3.create(0, panelCenter, -back),
      cloth,
    );
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      builder.box(
        side + "-front",
        AutoMovieEngineVector3.create(panelWidth, panelLength, WALL),
        AutoMovieEngineVector3.create(
          sign * (half - panelWidth / 2),
          panelCenter,
          front,
        ),
        cloth,
      );
      builder.box(
        side + "-side",
        AutoMovieEngineVector3.create(WALL, panelLength, front + back),
        AutoMovieEngineVector3.create(
          sign * (half + WALL / 2),
          panelCenter,
          (front - back) / 2,
        ),
        seam,
      );
      const at: number = sign * half;
      const ring: number = (d.sleeveWidth + WALL) / 2;
      const outside: number = d.sleeveWidth + WALL * 2;
      const sleeveY: number = -d.sleeveLength / 2;
      const sleeveFront: number = WALL * 3;
      for (const [edge, cross] of [
        ["inner", -1],
        ["outer", 1],
      ] as const)
        builder.box(
          side + "-sleeve-" + edge,
          AutoMovieEngineVector3.create(WALL, d.sleeveLength, outside),
          AutoMovieEngineVector3.create(
            at + cross * ring,
            sleeveY,
            sleeveFront,
          ),
          seam,
        );
      for (const [edge, cross] of [
        ["back", -1],
        ["front", 1],
      ] as const)
        builder.box(
          side + "-sleeve-" + edge,
          AutoMovieEngineVector3.create(d.sleeveWidth, d.sleeveLength, WALL),
          AutoMovieEngineVector3.create(
            at,
            sleeveY,
            sleeveFront + cross * ring,
          ),
          cloth,
        );
      builder.affordance({
        id: side === "left" ? "leftSleeveOpening" : "rightSleeveOpening",
        kind: "aperture",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(at, 0, sleeveFront + d.sleeveWidth / 2),
          AutoMovieEngineVector3.create(0, 0, -1),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        width: d.sleeveWidth,
        height: d.sleeveWidth,
        extent: null,
      });
      builder.affordance({
        id: side === "left" ? "leftSleeveExit" : "rightSleeveExit",
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(at, -d.sleeveLength, sleeveFront),
        ),
        extent: null,
      });
    }

    // A visible centered pull rides the zipper's upward travel in model space.
    const zipY: number = -d.length * 0.58;
    const zipZ: number = front + WALL;
    builder.box(
      "closurePath",
      AutoMovieEngineVector3.create(0.024, d.zipTravel + 0.02, WALL),
      AutoMovieEngineVector3.create(0, zipY + d.zipTravel / 2, zipZ),
      { color: "#b6c2b7" },
    );
    builder.box(
      "zipPull",
      AutoMovieEngineVector3.create(0.027, 0.021, WALL * 1.8),
      AutoMovieEngineVector3.create(0, zipY, zipZ + WALL),
      {
        color: "#f2b644",
      },
    );
    builder.affordance({
      id: "zip",
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, zipY, zipZ + WALL),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: d.zipTravel,
      parts: ["zipPull"],
    });
    builder.rod(
      "hold-stripe",
      0.018,
      AutoMovieEngineVector3.create(-0.035, panelTop, front + 0.035),
      AutoMovieEngineVector3.create(0.035, panelTop, front + 0.035),
      { color: "#e4a344" },
    );
    builder.affordance({
      id: "hold",
      kind: "handle",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, panelTop, front + 0.035),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      aperture: 0.036,
      length: 0.07,
      grip: "power",
      symmetry: "round",
      extent: null,
    });

    // The same handle on the back panel's collar edge, for a dresser standing behind the wearer.
    builder.rod(
      "back-collar-stripe",
      0.018,
      AutoMovieEngineVector3.create(-0.035, panelTop, -(back + 0.035)),
      AutoMovieEngineVector3.create(0.035, panelTop, -(back + 0.035)),
      { color: "#e4a344" },
    );
    builder.affordance({
      id: "backCollar",
      kind: "handle",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, panelTop, -(back + 0.035)),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      aperture: 0.036,
      length: 0.07,
      grip: "power",
      symmetry: "round",
      extent: null,
    });
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, 0),
      ),
      extent: null,
    });
    return builder.build(0.46);
  }

  /**
   * The affordance ids. The jacket's origin is the middle of the upper back,
   * `+Y` up and `+Z` forward:
   *
   * - `leftSleeveOpening`, `rightSleeveOpening`: each sleeve's top opening at the
   *   shoulder line on `+X` and `-X`, an aperture `sleeveWidth` square whose
   *   `+Y` points back along `-Z`, through which the arm goes in.
   * - `leftSleeveExit`, `rightSleeveExit`: where the arm leaves each sleeve, at
   *   the sleeve's bottom `sleeveLength` below, an unrotated socket.
   * - `hold`: the front collar edge, a 7 cm handle a hand holds in a power grip
   *   round its 36 mm, its `+Y` out along `+Z`; any turn about it is the same
   *   grasp.
   * - `backCollar`: the same handle on the back panel's collar edge, its `+Y` out
   *   along `-Z`, which a dresser standing behind the wearer takes.
   * - `wear`: the origin, an unrotated socket that seats on the wearer's upper
   *   back.
   * - `zip`: the zipper pull on the front placket, a slider whose travel moves it
   *   up toward the neck by up to `zipTravel`.
   */
  export type Affordance =
    | "leftSleeveOpening"
    | "leftSleeveExit"
    | "rightSleeveOpening"
    | "rightSleeveExit"
    | "hold"
    | "backCollar"
    | "wear"
    | "zip";

  /** The overall torso, clear short sleeves and zipper travel as metre values. */
  export type Dimension =
    | "width"
    | "depth"
    | "length"
    | "sleeveWidth"
    | "sleeveLength"
    | "zipTravel";

  /** Input constraints and optional scene identity. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The garment's stable scene identity. */
    id?: string;
  }
}

/*
 * The bounds of authored coarse garment dimensions in metres.
 */
const BANDS: Readonly<
  Record<AutoMovieArchetypeStageJacket.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    0.36,
    0.6,
    "Coarse wardrobe prop across its torso",
    true,
  ),
  depth: AutoMovieArchetypeBand.metres(
    0.24,
    0.42,
    "Coarse wardrobe prop around its torso",
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    0.45,
    0.69,
    "Coarse wardrobe prop along its back",
    true,
  ),
  sleeveWidth: AutoMovieArchetypeBand.metres(
    0.12,
    0.2,
    "Clear opening of a loose short sleeve",
    true,
  ),
  sleeveLength: AutoMovieArchetypeBand.metres(
    0.04,
    0.08,
    "Coarse length of a short sleeve",
    true,
  ),
  zipTravel: AutoMovieArchetypeBand.metres(
    0.13,
    0.27,
    "Visible pull distance across the front of the stage garment",
    true,
  ),
};

/*
 * Coarse staging proxy wall thickness, in metres.
 */
const WALL: number = 0.012;
