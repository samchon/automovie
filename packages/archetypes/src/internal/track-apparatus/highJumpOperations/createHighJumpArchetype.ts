import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHighJump } from "../../../sport/AutoMovieArchetypeHighJump";

/**
 * A vertical jump's apparatus: the high jump's two uprights and crossbar, or
 * the pole vault's standards, crossbar and planting box.
 */
export function createHighJumpArchetype(
  params: AutoMovieArchetypeHighJump.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHighJump.Affordance,
  AutoMovieArchetypeHighJump.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHighJump.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHighJump.Dimension>(
      "highJump",
      AutoMovieArchetypeHighJump.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeHighJump.Kind = params.kind ?? "highJump";
  const d: Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>> =
    draw.dimensions(
      AutoMovieArchetypeHighJump.BANDS[kind],
      AutoMovieArchetypeHighJump.BANDS,
    );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHighJump.Affordance,
    AutoMovieArchetypeHighJump.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: kind === "highJump" ? "high jump" : "pole vault",
    draw,
  });
  const radius: number = d.diameter! / 2;
  const centre: number = d.height! - radius;
  const length: number = d.length!;
  const at: number = kind === "highJump" ? 0 : d.setback!;

  // The high jump's uprights carry the bar's ends; a pole vault's standards stand clear of its ends and reach in with arms to the pegs.
  const standing: number =
    kind === "highJump"
      ? d.span! / 2
      : length / 2 + AutoMovieArchetypeHighJump.UPRIGHT;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    builder.rod(
      `upright-${side}`,
      AutoMovieArchetypeHighJump.UPRIGHT / 2,
      AutoMovieEngineVector3.create(sign * standing, 0, at),
      AutoMovieEngineVector3.create(
        sign * standing,
        d.height! + AutoMovieArchetypeHighJump.ABOVE,
        at,
      ),
      { color: "#d8d2c4", density: 2 },
    );
    if (kind === "poleVault")
      builder.rod(
        `arm-${side}`,
        AutoMovieArchetypeHighJump.UPRIGHT / 4,
        AutoMovieEngineVector3.create(
          sign * standing,
          d.height! - d.diameter! - AutoMovieArchetypeHighJump.UPRIGHT / 4,
          at,
        ),
        AutoMovieEngineVector3.create(
          (sign * d.span!) / 2,
          d.height! - d.diameter! - AutoMovieArchetypeHighJump.UPRIGHT / 4,
          at,
        ),
        { color: "#d8d2c4" },
      );
  }
  builder.rod(
    "crossbar",
    radius,
    AutoMovieEngineVector3.create(-length / 2, centre, at),
    AutoMovieEngineVector3.create(length / 2, centre, at),
    { color: "#e8c547", density: 0.3 },
  );
  builder.affordance({
    id: "bar",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, centre, at),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    aperture: d.diameter!,
    length,
  });
  if (kind === "poleVault") box(builder, d);
  return builder.build(d.mass!);
}

/*
 * A pole vault box sunk in the runway: its floor plate down the slope from the
 * runway at the box's front to the stop board's foot, the stop board from there
 * up to the zero line, each at the box's mean width, and the planting socket at
 * the foot.
 *
 * The foot lies behind the zero line by the runway length less the floor's run,
 * the run being the floor's slope length projected over the depth.
 * Parameter builder: The builder.
 * Parameter d: The drawn dimensions.
 */
function box(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHighJump.Affordance,
    AutoMovieArchetypeHighJump.Dimension
  >,
  d: Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>,
): void {
  const depth: number = d.boxDepth!;
  const run: number = Math.sqrt(d.boxFloor! ** 2 - depth ** 2);
  const front: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    0,
    -d.boxLength!,
  );
  const foot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    -depth,
    -d.boxLength! + run,
  );
  const lip: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0, 0);
  const width: number = (d.boxWidth! + d.boxEnd!) / 2;

  // Each plate is a box turned about X so its long side runs between its two ends, set back by half its thickness behind the inside face.
  function plate(
    id: string,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    behind: IAutoMovieVector3,
  ): void {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const tilt: number =
      Math.atan2(-span.y, span.z) / AutoMovieArchetypeUnits.DEGREE;
    builder.box(
      id,
      AutoMovieEngineVector3.create(
        width,
        AutoMovieArchetypeHighJump.PLATE,
        AutoMovieEngineVector3.length(span),
      ),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
        AutoMovieEngineVector3.scale(
          behind,
          AutoMovieArchetypeHighJump.PLATE / 2,
        ),
      ),
      {
        color: "#4a4d52",
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.create(1, 0, 0),
)(
          tilt,
        ),
      },
    );
  }
  plate(
    "box-floor",
    front,
    foot,
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.create(0, -run, -depth),
    ),
  );
  plate(
    "box-stop",
    foot,
    lip,
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.create(0, foot.z - lip.z, depth),
    ),
  );
  builder.affordance({
    id: "box",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(foot),
    extent: null,
  });
}
