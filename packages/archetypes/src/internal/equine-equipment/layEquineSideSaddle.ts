import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { solidsQuadrupedAttachments } from "../quadruped-equipment/solidsQuadrupedAttachments";
import { EQUINE_SIDE_SADDLE_HEAD } from "./EQUINE_SIDE_SADDLE_HEAD";
import { EQUINE_SIDE_SADDLE_SHORTER } from "./EQUINE_SIDE_SADDLE_SHORTER";
import { EQUINE_SIDE_SADDLE_WEIGHT } from "./EQUINE_SIDE_SADDLE_WEIGHT";
import { EQUINE_SIDE_SADDLE_WIDTH } from "./EQUINE_SIDE_SADDLE_WIDTH";
import type { EquineTackDimensions } from "./EquineTackDimensions";
import { layEquineStirrup } from "./layEquineStirrup";
import { reinEquineSaddle } from "./reinEquineSaddle";

/**
 * Lay the side saddle, its heads, its stirrup and its reins on an equid under
 * construction.
 * @param builder The equid under construction, its body laid.
 * @param d The equid's dimensions.
 * @param rig The equid's rest rig.
 */
export function layEquineSideSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  const top: number = rig.back + 0.04;
  const centre: number = rig.hitch.z;
  const front: number = centre + d.seatSize / 2;
  builder.box(
    "saddle",
    AutoMovieEngineVector3.create(EQUINE_SIDE_SADDLE_WIDTH, 0.04, d.seatSize),
    AutoMovieEngineVector3.create(0, top - 0.02, centre),
    {
      color: "#3a2a20",
      share: (100 * EQUINE_SIDE_SADDLE_WEIGHT) / d.mass,
    },
  );

  // Sat sideways from the near side, behind the fixed head so the right thigh clears it, the sitting surface reaching back to the spine; the stirrup lies behind it, under the sitter's left foot.
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(EQUINE_SIDE_SADDLE_WIDTH / 2, top, centre - 0.06),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    depth: EQUINE_SIDE_SADDLE_WIDTH / 2 + 0.02,
    width: d.seatSize / 2,
    // The left foot rests in the one stirrup laid below; the right leg lies
    // over the fixed head.
    footrests: { left: "leftStirrup" },
  });

  // The fixed head rises at the front just left of the spine; the right thigh lies over its top.
  const head: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    EQUINE_SIDE_SADDLE_HEAD.near,
    top + EQUINE_SIDE_SADDLE_HEAD.rise,
    front - 0.02,
  );
  builder.rod(
    "fixed-head",
    0.025,
    AutoMovieEngineVector3.create(
      EQUINE_SIDE_SADDLE_HEAD.near,
      top,
      front - 0.06,
    ),
    head,
    {
      color: "#3a2a20",
      share: 0,
    },
  );
  builder.affordance({
    id: "fixedHead",
    kind: "bar",
    frame: AutoMovieArchetypeFrame.facing(
      head,
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    aperture: 0.05,
    length: 0.08,
  });

  // The leaping head curves down and forward on the near side; the left thigh presses up under it.
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0.1,
    top - 0.01,
    front - 0.16,
  );
  const to: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0.17,
    top - 0.06,
    front - 0.08,
  );
  builder.rod("leaping-head", 0.02, from, to, {
    color: "#3a2a20",
    share: 0,
  });
  builder.affordance({
    id: "leapingHead",
    kind: "bar",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.prepareLerp(from, to)(0.5),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.subtract(to, from),
    ),
    extent: null,
    aperture: 0.04,
    length: AutoMovieEngineVector3.distance(from, to),
  });

  // One stirrup, on the near side only.
  layEquineStirrup(builder, {
    side: "left",
    tread: AutoMovieEngineVector3.create(
      rig.barrel.halfWidth + 0.03,
      top - d.stirrupDrop + EQUINE_SIDE_SADDLE_SHORTER,
      centre - 0.12,
    ),
    width: d.stirrupWidth,
    drop: d.stirrupDrop - EQUINE_SIDE_SADDLE_SHORTER,
    leathers: [
      HORSE_BANDS.stirrupDrop.minimum - EQUINE_SIDE_SADDLE_SHORTER,
      HORSE_BANDS.stirrupDrop.maximum - EQUINE_SIDE_SADDLE_SHORTER,
    ],
    saddle: { x: EQUINE_SIDE_SADDLE_WIDTH / 2, y: top - 0.02 },
    barrel: solidsQuadrupedAttachments(rig).trunk,
    color: "#3a2a20",
  });
  reinEquineSaddle(builder, d, rig, "left");
  reinEquineSaddle(builder, d, rig, "right");
}
