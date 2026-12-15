import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHighJump } from "../../sport/equipment/AutoMovieArchetypeHighJump";

/**
 * A pole vault box sunk in the runway: its floor plate down the slope from the
 * runway at the box's front to the stop board's foot, the stop board from there
 * up to the zero line, each at the box's mean width, and the planting socket at
 * the foot.
 *
 * The foot lies behind the zero line by the runway length less the floor's run,
 * the run being the floor's slope length projected over the depth.
 *
 * @param builder The builder.
 * @param d The drawn dimensions.
 */
export function highJumpBox(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHighJump.Affordance,
    AutoMovieArchetypeHighJump.Dimension
  >,
  d: Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>,
): void {
  const depth: number = d.boxDepth!;
  const run: number = Math.sqrt(d.boxFloor! ** 2 - depth ** 2);
  const front: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    0,
    0,
    -d.boxLength!,
  );
  const foot: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    0,
    -depth,
    -d.boxLength! + run,
  );
  const lip: IAutoMovieVector3 = AutoMovieCoreVector3.create(0, 0, 0);
  const width: number = (d.boxWidth! + d.boxEnd!) / 2;

  // Each plate is a box turned about X so its long side runs between its two ends, set back by half its thickness behind the inside face.
  function plate(
    id: string,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    behind: IAutoMovieVector3,
  ): void {
    const span: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(to, from);
    const tilt: number =
      Math.atan2(-span.y, span.z) / AutoMovieArchetypeUnits.DEGREE;
    builder.box(
      id,
      AutoMovieCoreVector3.create(
        width,
        AutoMovieArchetypeHighJump.PLATE,
        AutoMovieCoreVector3.length(span),
      ),
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(AutoMovieCoreVector3.add(from, to), 0.5),
        AutoMovieCoreVector3.scale(
          behind,
          AutoMovieArchetypeHighJump.PLATE / 2,
        ),
      ),
      {
        color: "#4a4d52",
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle(
          AutoMovieCoreVector3.create(1, 0, 0),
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
    AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.create(0, -run, -depth),
    ),
  );
  plate(
    "box-stop",
    foot,
    lip,
    AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.create(0, foot.z - lip.z, depth),
    ),
  );
  builder.affordance({
    id: "box",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(foot),
    extent: null,
  });
}
