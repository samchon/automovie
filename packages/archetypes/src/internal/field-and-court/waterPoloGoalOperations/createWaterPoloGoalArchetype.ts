import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeWaterPoloGoalData } from "../AutoMovieArchetypeWaterPoloGoalData";
import { AutoMovieArchetypeWaterPoloGoal } from "../../../sport/AutoMovieArchetypeWaterPoloGoal";

/** One floating water polo goal for deep water. */
export function createWaterPoloGoalArchetype(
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
