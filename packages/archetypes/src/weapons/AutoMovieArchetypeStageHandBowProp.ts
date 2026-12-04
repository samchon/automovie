import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";
import { BowRecipe } from "../internal/stage-prop-geometry/BowRecipe";
import { StageBowConstruction } from "../internal/stage-prop-geometry/StageBowConstruction";
import { StageHandBowPropRecipe } from "../internal/stage-prop-geometry/StageHandBowPropRecipe";
import { bowLimbs } from "../internal/stage-prop-geometry/bowLimbs";

/** Public operations for Auto Movie Archetype Stage Hand Bow Prop. */
export namespace AutoMovieArchetypeStageHandBowProp {
  /**
   * Hand-held bow silhouette for screen staging.
   *
   * The profile keeps its existing actor handle, resting seat and animated soft
   * display curve.
   *
   * @param params An inert display model, its silhouette dimensions, and the
   *   scene id.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageHandBowProp.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageHandBowProp.Affordance,
    AutoMovieArchetypeStageHandBowProp.Dimension
  > {
    const kind: AutoMovieArchetypeStageHandBowProp.Kind = params.kind;
    return StageBowConstruction(kind, params, seed, (builder, d) => {
      // The string a brace height clear of the belly; each limb a straight rod from the grip to its nock, lifted so the lower limb's tilted collider, a capsule as long as the rod, rests on the floor.
      const length: number = d.length!;
      const r: number = d.depth! / 2;
      const string: number = r + (d.brace ?? length * BowRecipe.BRACE);
      const limb: number = Math.hypot(length / 2, string);
      const floor: number = r * (1 - length / 2 / limb);
      const centre: number = floor + length / 2;
      const low: ReturnType<typeof AutoMovieEngineVector3.create> =
        AutoMovieEngineVector3.create(0, floor, string);
      const high: ReturnType<typeof AutoMovieEngineVector3.create> =
        AutoMovieEngineVector3.create(0, floor + length, string);
      const grip: ReturnType<typeof AutoMovieEngineVector3.create> =
        AutoMovieEngineVector3.create(0, centre, 0);
      const wood: ICreateStageHandBowPropWood =
        kind === "longbow" ? { surface: "wood" } : {};
      builder.rod("lowerLimb", r, low, grip, { color: "#a8743f", ...wood });
      builder.rod("upperLimb", r, grip, high, { color: "#a8743f", ...wood });
      builder.ball("grip", r, grip, { color: "#8a5a2b", ...wood });
      builder.ball(
        "nockingPoint",
        BowRecipe.STRING,
        AutoMovieEngineVector3.create(0, centre, string),
        {
          color: "#c9a227",
        },
      );

      // The string: its nocking point slides back along `+Z` from brace to the draw length from the grip.
      const travel: number = BowRecipe.DRAW_LENGTH[kind] - string;
      builder.affordance({
        id: "string",
        kind: "slider",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, centre, string),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
        travel,
        parts: ["nockingPoint"],
      });
      builder.affordance({
        id: "nock",
        kind: "socket",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, centre, string),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        rides: "string",
      });

      // Each limb turns about the grip's sideways axis, the upper's positive turn and the lower's bringing its tip back toward the string, by the table that keeps the tip the string's half length from the nocking point.
      const table: IAutoMovieAffordanceCoupling.IPoint[] = bowLimbs(
        length / 2,
        string,
        travel,
      ).map(
        ([leader, follower]: [
          number,
          number,
        ]): IAutoMovieAffordanceCoupling.IPoint => ({
          leader,
          follower,
        }),
      );
      for (const [id, sign] of [
        ["upperLimb", 1],
        ["lowerLimb", -1],
      ] as const)
        builder.affordance({
          id,
          kind: "hinge",
          frame: AutoMovieArchetypeFrame.facing(
            grip,
            AutoMovieEngineVector3.create(sign, 0, 0),
            AutoMovieEngineVector3.create(0, 0, 1),
          ),
          extent: null,
          travel: table[table.length - 1]!.follower,
          parts: [id],
          follows: { type: "table", id: "string", table },
        });

      // The string's halves, each from a limb tip to the nocking point, laid again at every pose.
      for (const [id, part, at] of [
        ["string-upper", "upperLimb", limb / 2],
        ["string-lower", "lowerLimb", -limb / 2],
      ] as const)
        builder.span(
          id,
          { type: "part", part, at: AutoMovieEngineVector3.create(0, at, 0) },
          { type: "affordance", affordance: "nock" },
          BowRecipe.STRING,
          { color: "#e8e1cf" },
        );
      builder.affordance({
        id: "grip",
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          grip,
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        aperture: d.depth!,
      });
      // The rest on the stave's side, square to the string the drawn nocking height below the nocking point, as a tuned bow sets it.
      builder.affordance({
        id: "rest",
        kind: "surface",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(-r, centre - d.nockHeight!, 0),
          AutoMovieEngineVector3.create(-1, 0, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
        width: d.depth!,
        depth: d.depth!,
      });
      return builder.build(
        d.mass!,
        kind === "longbow" ? { rests: "wood" } : {},
      );
    });
  }

  /**
   * The read bows by kind: a longbow's `s1`, `s2` and `s3`, the Mary Rose bow
   * X1-3's approximations S1, S2 and S3; a recurve's `hoyt68` and `hoyt70`,
   * Hoyt's 68 and 70 in recurves on a 25 in Grand Prix riser; a horse bow's
   * `warrior` and `zenith`, the Freddie Warrior and Zenith bows.
   */
  export type Model =
    | "s1"
    | "s2"
    | "s3"
    | "hoyt68"
    | "hoyt70"
    | "warrior"
    | "zenith";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "brace"
    | "depth"
    | "draw"
    | "length"
    | "mass"
    | "nockHeight";

  /**
   * The bows' shared affordance ids, documented on
   * `AutoMovieArchetypeBow.Affordance`. This producer builds `grip`, `string`,
   * `nock`, `rest`, `upperLimb` and `lowerLimb`.
   */
  export type Affordance = AutoMovieArchetypeBow.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StageHandBowPropRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "longbow" | "recurve" | "horseBow";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBow.IParams,
    "id" | "length" | "depth" | "brace" | "nockHeight" | "mass" | "draw"
  > {
    /** The profile with the required outline. */
    kind: Kind;
    /** A model from this form's catalogue. */
    model?: Model;
    /** The draw-weight catalogue choice, available on the horse-bow silhouette. */
    weight?: AutoMovieArchetypeBow.Weight;
  }
}

interface ICreateStageHandBowPropWood {
  surface?: "wood";
}
