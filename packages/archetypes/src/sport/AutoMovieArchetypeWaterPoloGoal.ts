import "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeWaterPoloGoalData } from "../internal/field-and-court/AutoMovieArchetypeWaterPoloGoalData";

/** Constructs the water polo goal archetype from its recipe. */
export namespace AutoMovieArchetypeWaterPoloGoal {
  /**
   * One floating water polo goal for deep water. The front of the aperture is Z
   * = 0, the waterline is Y = 0 and the playing area lies along +Z. The
   * recorded goal mouth is the inside opening from water to crossbar, without
   * counting the posts or the net. Frame and aperture dimensions follow the
   * federation. Net thickness, floats and the assembly mass are staged.
   *
   * @param params Optional scene identity and fixed aperture overrides.
   * @param seed Provenance seed. The reference dimensions are fixed.
   * @returns A floating frame, open scoring aperture and visible net pocket.
   */
  export function create(
    params: AutoMovieArchetypeWaterPoloGoal.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWaterPoloGoal.Affordance,
    AutoMovieArchetypeWaterPoloGoal.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeWaterPoloGoal.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "waterPoloGoal",
        AutoMovieArchetypeWaterPoloGoal.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeWaterPoloGoal.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeWaterPoloGoal.BANDS);
    const builder: Build = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "floating water polo goal",
      material: "composite",
      acoustic: "metal",
      draw,
    });
    const half: number = d.width / 2;
    const post: number = half + d.bar / 2;
    const top: number = d.height + d.bar / 2;
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      builder.box(
        `post-${side}`,
        AutoMovieArchetypeWaterPoloGoalData.v(d.bar, d.height, d.bar),
        AutoMovieArchetypeWaterPoloGoalData.v(
          sign * post,
          d.height / 2,
          -d.bar / 2,
        ),
        { color: FRAME },
      );
      builder.box(
        `float-${side}`,
        AutoMovieArchetypeWaterPoloGoalData.v(0.14, 0.13, d.depth + d.bar),
        AutoMovieArchetypeWaterPoloGoalData.v(
          sign * (post + 0.08),
          -0.03,
          -d.depth / 2,
        ),
        { color: FRAME },
      );
      builder.rod(
        `top-stay-${side}`,
        0.017,
        AutoMovieArchetypeWaterPoloGoalData.v(sign * post, top, -d.bar),
        AutoMovieArchetypeWaterPoloGoalData.v(sign * post, 0.66, -d.depth),
        { color: FRAME },
      );
      builder.rod(
        `rear-stay-${side}`,
        0.017,
        AutoMovieArchetypeWaterPoloGoalData.v(sign * post, 0.03, -d.depth),
        AutoMovieArchetypeWaterPoloGoalData.v(sign * post, 0.66, -d.depth),
        { color: FRAME },
      );
    }
    builder.box(
      "crossbar",
      AutoMovieArchetypeWaterPoloGoalData.v(d.width + 2 * d.bar, d.bar, d.bar),
      AutoMovieArchetypeWaterPoloGoalData.v(0, top, -d.bar / 2),
      { color: FRAME },
    );
    net(builder, d, half);
    builder.affordance({
      id: "mouth",
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieArchetypeWaterPoloGoalData.v(0, 0, 0),
      ),
      extent: null,
      width: d.width,
      height: d.height,
    });
    return builder.build(d.mass);
  }

  /* The aperture and net dimensions for one deep-water reference field. */
  /**
   * The affordance id `mouth`: the scoring opening in the goal's front plane `Z
   * = 0`, an unrotated frame at the waterline midway between the posts. The
   * opening is the inside `width` along `X` and the inside `height` from the
   * water to the crossbar, without the posts.
   */
  export type Affordance = "mouth";
  /** Inside mouth width and height, post section, cleared pocket depth and mass. */
  export type Dimension = "width" | "height" | "bar" | "depth" | "mass";
  /** Optional scene identity and reference dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;
  }
  /** Units of each assembled reference figure. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    bar: "m",
    depth: "m",
    mass: "kg",
  };
  /**
   * The fixed opening and bar section, with a model pocket beyond the required
   * clearance.
   */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.metres(
      3,
      3,
      AutoMovieArchetypeWaterPoloGoalData.RULES,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.9,
      0.9,
      AutoMovieArchetypeWaterPoloGoalData.RULES,
    ),
    bar: AutoMovieArchetypeBand.metres(
      0.075,
      0.075,
      AutoMovieArchetypeWaterPoloGoalData.RULES,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.55,
      0.55,
      `${AutoMovieArchetypeWaterPoloGoalData.RULES}. Film pocket deeper than the 0.30 m minimum.`,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      35,
      35,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}

const FRAME: string = "#fbf9ef";
const NET: string = "#d9dde0";

/*
 * The three side surfaces and the top of the pocket use one shared set of
 * corners.
 */
function net(
  builder: Build,
  d: Readonly<Record<AutoMovieArchetypeWaterPoloGoal.Dimension, number>>,
  half: number,
): void {
  const rows: number = 8;
  const columns: number = 23;
  const rear: number = 0.66;
  const twine: number = 0.003;
  for (let i: number = 0; i <= columns; ++i) {
    const x: number = (i / columns - 0.5) * d.width;
    builder.rod(
      `net-top-${i}`,
      twine,
      AutoMovieArchetypeWaterPoloGoalData.v(x, d.height, -d.bar),
      AutoMovieArchetypeWaterPoloGoalData.v(x, rear, -d.depth),
      { color: NET },
    );
    builder.rod(
      `net-back-${i}`,
      twine,
      AutoMovieArchetypeWaterPoloGoalData.v(x, 0, -d.depth),
      AutoMovieArchetypeWaterPoloGoalData.v(x, rear, -d.depth),
      { color: NET },
    );
  }
  for (let i: number = 1; i <= rows; ++i) {
    const u: number = i / rows;
    builder.rod(
      `net-cross-${i}`,
      twine,
      AutoMovieArchetypeWaterPoloGoalData.v(-half, rear * u, -d.depth),
      AutoMovieArchetypeWaterPoloGoalData.v(half, rear * u, -d.depth),
      { color: NET },
    );
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const)
      builder.rod(
        `net-${side}-${i}`,
        twine,
        AutoMovieArchetypeWaterPoloGoalData.v(
          sign * half,
          d.height * u,
          -d.bar,
        ),
        AutoMovieArchetypeWaterPoloGoalData.v(sign * half, rear * u, -d.depth),
        { color: NET },
      );
  }
}

type Build = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeWaterPoloGoal.Affordance,
  AutoMovieArchetypeWaterPoloGoal.Dimension
>;
