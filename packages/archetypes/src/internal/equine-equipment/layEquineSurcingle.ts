import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { IQuadrupedBarrelWrap } from "../quadruped-anatomy/IQuadrupedBarrelWrap";
import { wrapQuadrupedBarrel } from "../quadruped-anatomy/wrapQuadrupedBarrel";

import { EQUINE_SURCINGLE_AHEAD } from "./EQUINE_SURCINGLE_AHEAD";
import { EQUINE_SURCINGLE_PAD } from "./EQUINE_SURCINGLE_PAD";
import { EQUINE_SURCINGLE_SPREAD } from "./EQUINE_SURCINGLE_SPREAD";
import { EQUINE_SURCINGLE_HANDLE } from "./EQUINE_SURCINGLE_HANDLE";
import { EQUINE_SURCINGLE_SEAT } from "./EQUINE_SURCINGLE_SEAT";

/**
 * Lay the surcingle, its handles and the back pad on an equid under
 * construction.
 * Parameter builder: The equid under construction, its body laid.
 * Parameter rig: The equid's rest rig.
 */
export function layEquineSurcingle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  const back: number = rig.back;
  const z: number = rig.hitch.z + EQUINE_SURCINGLE_AHEAD;
  const top: number = back + EQUINE_SURCINGLE_PAD.thick;
  const quiet: NonNullable<Parameters<typeof builder.rod>[4]> = {
    color: "#2f3a4a",
    share: 0,
  };
  builder.box(
    "surcingle",
    AutoMovieEngineVector3.create(0.3, 0.03, 0.1),
    AutoMovieEngineVector3.create(0, back + 0.015, z),
    quiet,
  );

  // Each side strap wraps the barrel's oval a strap's radius out, from under the box's edge down to the flank at the axis.
  const axis: number = back - rig.barrel.halfDepth;
  const from: number = Math.acos(Math.min(1, 0.15 / rig.barrel.halfWidth));
  for (const sign of [1, -1] as const) {
    const points: IAutoMovieVector3[] = Array.from(
      { length: STRAP.segments + 1 },
      (_: unknown, k: number): IAutoMovieVector3 => {
        const at: IQuadrupedBarrelWrap = wrapQuadrupedBarrel(
          rig.barrel,
          from * (1 - k / STRAP.segments),
          STRAP.radius,
        );
        return AutoMovieEngineVector3.create(
          sign * at.across,
          axis + at.along,
          z,
        );
      },
    );
    points.slice(1).forEach((to: IAutoMovieVector3, k: number): void => {
      builder.rod(
        `surcingle-${sign > 0 ? "left" : "right"}-${k + 1}`,
        STRAP.radius,
        points[k]!,
        to,
        quiet,
      );
    });
  }

  // Each handle is a bar running fore and aft, gripped from above, on its own side of the spine.
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = (sign * EQUINE_SURCINGLE_SPREAD) / 2;
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      x,
      top + EQUINE_SURCINGLE_HANDLE.rise,
      z,
    );
    const fore: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      x,
      grip.y,
      z + EQUINE_SURCINGLE_HANDLE.length / 2,
    );
    const aft: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      x,
      grip.y,
      z - EQUINE_SURCINGLE_HANDLE.length / 2,
    );
    builder.rod(`handle-${side}`, 0.015, aft, fore, quiet);
    builder.rod(
      `handle-${side}-fore`,
      0.012,
      AutoMovieEngineVector3.create(x, back + 0.03, fore.z),
      fore,
      quiet,
    );
    builder.rod(
      `handle-${side}-aft`,
      0.012,
      AutoMovieEngineVector3.create(x, back + 0.03, aft.z),
      aft,
      quiet,
    );
    builder.affordance({
      id: `${side}Handle`,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        grip,
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: 0.03,
      length: EQUINE_SURCINGLE_HANDLE.length,
    });
  }

  // The pad behind the surcingle: a surface to kneel and stand on, and the basic seat astride at its front.
  const middle: number = z - 0.05 - EQUINE_SURCINGLE_PAD.length / 2;
  builder.box(
    "pad",
    AutoMovieEngineVector3.create(EQUINE_SURCINGLE_PAD.width, EQUINE_SURCINGLE_PAD.thick, EQUINE_SURCINGLE_PAD.length),
    AutoMovieEngineVector3.create(0, back + EQUINE_SURCINGLE_PAD.thick / 2, middle),
    { color: "#d8d2c4", share: 0 },
  );
  builder.affordance({
    id: "pad",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, middle),
    ),
    extent: null,
    width: EQUINE_SURCINGLE_PAD.width,
    depth: EQUINE_SURCINGLE_PAD.length,
  });
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, z - 0.08),
    ),
    extent: null,
    depth: EQUINE_SURCINGLE_SEAT,
    width: EQUINE_SURCINGLE_PAD.width,
    astride: true,
    mount: "left",
  });
}

/**
 * The surcingle's side strap: its round radius, metres, and the straight
 * pieces that draw its wrap from the box's edge to the flank (estimates).
 */
const STRAP = { radius: 0.02, segments: 8 };
