import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeGoal } from "./AutoMovieArchetypeGoal";
import { GoalBuild } from "./internal/GoalBuild";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";

/** Public operations for Auto Movie Archetype Field Goal. */
export namespace AutoMovieArchetypeFieldGoal {
  /**
   * A rectangular field, court or ice goal with a scoring opening.
   *
   * Two posts and a crossbar stand in the XY plane. The field faces +Z, and
   * mouth marks the scoring aperture.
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
    params: AutoMovieArchetypeFieldGoal.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFieldGoal.Affordance,
    AutoMovieArchetypeFieldGoal.Dimension
  > {
    const kind: AutoMovieArchetypeFieldGoal.Kind =
      params.kind === undefined ? "footballGoal" : params.kind;

    const {
      builder,
      d,
    }: ReturnType<
      typeof GoalBuild.draw<AutoMovieArchetypeFieldGoal.Affordance>
    > = GoalBuild.draw(kind, params, seed);
    rectangularGoal(
      builder,
      d,
      kind === "iceHockeyGoal" || kind === "lacrosseGoal",
    );
    return builder.build(d.mass!);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "bar" | "height" | "mass" | "width";

  /**
   * The affordance ids:
   *
   * - `crossbar`: the crossbar, a bar gripped in a power grip along its whole
   *   length, the mouth's `width` plus both posts. Its frame sits on the bar's
   *   axis above the mouth's middle, with `+X` along the bar and `+Y` along
   *   `+Z`, the field's side. An ice hockey or lacrosse pipe gives the same
   *   grasp at any turn; a square bar repeats it after half a turn.
   * - `leftPost`, `rightPost`: the posts on `+X` and `-X`, each a bar gripped in
   *   a power grip over its height from the ground to the crossbar's lower
   *   edge. Each frame sits on the post's axis halfway up it, with `+X` up the
   *   post and `+Y` along `+Z`; the hand wraps the post's section (`bar`).
   * - `mouth`: the scoring opening in the goal's plane `Z = 0`, an unrotated
   *   frame at the ground's middle between the posts. The opening is `width`
   *   along `X` and `height` up from the ground.
   */
  export type Affordance = "crossbar" | "leftPost" | "mouth" | "rightPost";

  /** Goals of the same rectangular frame family, in catalogue order. */
  export const KINDS: readonly AutoMovieArchetypeFieldGoal.Kind[] = [
    "footballGoal",
    "fieldHockeyGoal",
    "iceHockeyGoal",
    "lacrosseGoal",
    "handballGoal",
  ];

  /**
   * The sport whose goal supplies the geometry and bands:
   *
   * - `footballGoal`: a football goal; the default.
   * - `fieldHockeyGoal`: a field hockey goal.
   * - `iceHockeyGoal`: an ice hockey goal, of round pipe.
   * - `lacrosseGoal`: a lacrosse goal, of round pipe.
   * - `handballGoal`: a handball goal.
   */
  export type Kind =
    | "footballGoal"
    | "fieldHockeyGoal"
    | "iceHockeyGoal"
    | "lacrosseGoal"
    | "handballGoal";

  /** The identifier and overrides that apply to this profile. */
  export interface IParams extends Pick<
    AutoMovieArchetypeGoal.IParams,
    "id" | "width" | "height" | "bar" | "mass"
  > {
    /** The sport profile. Omission selects the football goal. */
    kind?: Kind;
  }
}

/*
 * The builder for this field or court apparatus.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
>;

/*
 * The saved goal dimensions in their local units.
 */
type Drawn = Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;

/*
 * Build two posts and a crossbar around the scoring opening. Field goals and
 * handball use square sections, while ice hockey and lacrosse use pipes. The
 * mouth lies in the goal plane.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 * Parameter round: Whether the frame uses pipes.
 */
function rectangularGoal(builder: Builder, d: Drawn, round: boolean): void {
  const half: number = d.width! / 2;
  const height: number = d.height!;
  const bar: number = d.bar!;
  const x: number = half + bar / 2;
  const color: string = round ? "#d53635" : "#f7f7f7";
  for (const [id, sign] of [
    ["post-left", 1],
    ["post-right", -1],
  ] as const) {
    if (round)
      builder.rod(
        id,
        bar / 2,
        AutoMovieEngineVector3.create(sign * x, 0, 0),
        AutoMovieEngineVector3.create(sign * x, height + bar / 2, 0),
        { color },
      );
    else
      builder.box(
        id,
        AutoMovieEngineVector3.create(bar, height + bar, bar),
        AutoMovieEngineVector3.create(sign * x, (height + bar) / 2, 0),
        { color },
      );
  }
  if (round)
    builder.rod(
      "crossbar",
      bar / 2,
      AutoMovieEngineVector3.create(-x, height + bar / 2, 0),
      AutoMovieEngineVector3.create(x, height + bar / 2, 0),
      { color },
    );
  else
    builder.box(
      "crossbar",
      AutoMovieEngineVector3.create(d.width! + 2 * bar, bar, bar),
      AutoMovieEngineVector3.create(0, height + bar / 2, 0),
      { color },
    );
  builder.affordance({
    id: "crossbar",
    kind: "bar",
    symmetry: round ? "round" : "half",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height + bar / 2, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: bar,
    length: d.width! + 2 * bar,
  });
  GoalBuild.posts(builder, x, height, bar);
  builder.affordance({
    id: "mouth",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: d.width!,
    height,
  });
}
