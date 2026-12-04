import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import * as QuadrupedBarrel from "../../quadruped-anatomy/QuadrupedBarrel";
import type { Dimensions } from "../EquineTack";

import { ESTIMATES } from "./ESTIMATES";
import { passes } from "./passes";
import { SIDES } from "./SIDES";
import { ENDS } from "./ENDS";
import { chest } from "./chest";

/**
 * Lay the harness on a horse under construction.
 * Parameter builder: The horse under construction, its body laid.
 * Parameter d: The horse's drawn dimensions.
 * Parameter rig: The horse's rest rig.
 */
export function lay(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: Dimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  const r: number = ESTIMATES.strap;
  const barrel: QuadrupedBarrel.ISection = rig.barrel;
  const half: number = rig.trunk / 2;
  const axis: number = rig.back - barrel.halfDepth;
  const strap = { color: LEATHER, share: 0 };
  const metal = { color: METAL, share: 0 };
  const pass: ReturnType<typeof passes> = passes(rig);
  function mirror(p: IAutoMovieVector3, sign: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.create(sign * p.x, p.y, p.z);
  }
  function rods(prefix: string, points: readonly IAutoMovieVector3[]): void {
    return points
      .slice(1)
      .forEach((to: IAutoMovieVector3, k: number): void => {
        builder.rod(`${prefix}-${k + 1}`, r, points[k]!, to, strap);
      });
  }
  function arc(
    at: (angle: number) => IAutoMovieVector3,
    from: number,
    to: number,
  ): IAutoMovieVector3[] {
    return Array.from(
      { length: ESTIMATES.arc + 1 },
      (_: unknown, k: number): IAutoMovieVector3 =>
        at(from + ((to - from) * k) / ESTIMATES.arc),
    );
  }

  // The breast collar: along each side from the point of draft to the shoulder joint's plane, and round the front of the chest between.
  const draft: IAutoMovieVector3 = rig.draft;
  const w: number = draft.x;
  for (const [side, sign] of SIDES) {
    builder.rod(
      `collar-${side}`,
      r,
      mirror(draft, sign),
      AutoMovieEngineVector3.create(sign * w, draft.y, half),
      strap,
    );
    builder.ball(
      ENDS.draft[side],
      ESTIMATES.ring,
      mirror(draft, sign),
      metal,
    );
  }
  rods(
    "collar",
    arc((angle: number): IAutoMovieVector3 => chest(rig, angle), 0, Math.PI),
  );

  // The neck strap: from the collar's front up over the neck just ahead of the withers, a ring on each side carrying a driving line.
  for (const [side, sign] of SIDES) {
    builder.rod(
      `neck-strap-${side}`,
      r,
      mirror(pass.foot, sign),
      pass.crest,
      strap,
    );
    builder.ball(
      ENDS.ring[side],
      ESTIMATES.ring,
      mirror(pass.ring, sign),
      metal,
    );
  }

  // The driving saddle at the hitch, its terrets on top, and the girth round the barrel through the tugs.
  const saddle: number = rig.hitch.z;
  builder.box(
    "pad",
    AutoMovieEngineVector3.create(
      ESTIMATES.pad.width,
      ESTIMATES.pad.thickness,
      ESTIMATES.pad.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      rig.back + ESTIMATES.pad.thickness / 2,
      saddle,
    ),
    { color: LEATHER, share: 0 },
  );
  for (const [side, sign] of SIDES) {
    builder.ball(
      ENDS.terret[side],
      ESTIMATES.ring,
      mirror(pass.terret, sign),
      metal,
    );
    builder.ball(
      `tug-${side}`,
      2 * ESTIMATES.ring,
      AutoMovieEngineVector3.create(
        sign * (barrel.halfWidth + r),
        axis,
        saddle,
      ),
      {
        color: LEATHER,
        share: 0,
      },
    );
  }

  // The girth's centre runs a strap's radius outside the barrel's oval.
  function girth(angle: number): IAutoMovieVector3 {
    const at: QuadrupedBarrel.IWrap = QuadrupedBarrel.wrap(barrel, angle, r);
    return AutoMovieEngineVector3.create(at.across, axis + at.along, saddle);
  }
  rods("girth", arc(girth, Math.PI / 3, -(4 * Math.PI) / 3));

  // The backstrap from behind the saddle along the back to the croup, the crupper down to the tail's root.
  // The rear end's median section is a circle of the half-depth, the dock in its plane.
  const quarters: IAutoMovieVector3 = rig.quarters;
  const croup: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    quarters.y + barrel.halfDepth + r,
    quarters.z,
  );
  builder.rod(
    "backstrap",
    r,
    AutoMovieEngineVector3.create(
      0,
      rig.back + r,
      saddle - ESTIMATES.pad.length / 2,
    ),
    croup,
    strap,
  );
  builder.rod(
    "crupper",
    r,
    croup,
    AutoMovieEngineVector3.add(
      quarters,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(rig.dock, quarters),
        ),
        barrel.halfDepth + r,
      ),
    ),
    strap,
  );

  // The breeching round the hindquarters' rear end at its drop below the point of buttock, held up by a hip strap on each side.
  // The rear end's level section there is the barrel's oval in miniature, lateral and rearward.
  const seat: number = rig.buttock.y - d.breechingDrop;
  const share: number = Math.sqrt(
    Math.max(0, 1 - (d.breechingDrop / barrel.halfDepth) ** 2),
  );
  const level: QuadrupedBarrel.ISection = {
    halfWidth: barrel.halfWidth * share,
    halfDepth: barrel.halfDepth * share,
  };
  function behind(angle: number): IAutoMovieVector3 {
    const at: QuadrupedBarrel.IWrap = QuadrupedBarrel.wrap(level, angle, r);
    return AutoMovieEngineVector3.create(
      at.across,
      seat,
      quarters.z - at.along,
    );
  }
  rods("breeching", arc(behind, 0, Math.PI));
  const reach: number = level.halfWidth + r;
  const flank: number = rig.limbs.leftHind[1]!.z;
  for (const [side, sign] of SIDES) {
    builder.rod(
      `breeching-${side}`,
      r,
      AutoMovieEngineVector3.create(sign * reach, seat, quarters.z),
      AutoMovieEngineVector3.create(sign * reach, seat, flank),
      strap,
    );
    const hip: QuadrupedBarrel.IWrap = QuadrupedBarrel.wrap(
      barrel,
      Math.PI / 4,
      r,
    );
    const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * hip.across,
      quarters.y + hip.along,
      quarters.z,
    );
    builder.rod(`hip-${side}`, r, croup, shoulder, strap);
    builder.rod(
      `hip-${side}-drop`,
      r,
      shoulder,
      AutoMovieEngineVector3.create(sign * reach, seat, quarters.z),
      strap,
    );
  }

  // The bridle: the crownpiece over the poll, a cheekpiece down each side to its bit ring with a blinker on it, and the bit across the mouth.
  const head: number = rig.headRadius;
  const crown: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    rig.poll.y + head + r,
    rig.poll.z,
  );
  for (const [side, sign] of SIDES) {
    const top: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * (head + r),
      rig.poll.y,
      rig.poll.z,
    );
    const ring: IAutoMovieVector3 = mirror(pass.bit, sign);
    builder.rod(`crown-${side}`, r, crown, top, strap);
    builder.rod(`cheek-${side}`, r, top, ring, strap);
    builder.ball(ENDS.bit[side], ESTIMATES.ring, ring, metal);
    builder.box(
      `blinker-${side}`,
      AutoMovieEngineVector3.create(
        0.01,
        ESTIMATES.blinker.height,
        ESTIMATES.blinker.length,
      ),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          top,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(ring, top),
            ESTIMATES.blinker.along,
          ),
        ),
        AutoMovieEngineVector3.create(sign * r, 0, 0),
      ),
      { color: LEATHER, share: 0 },
    );
  }
  builder.rod(
    "bit",
    ESTIMATES.ring / 2,
    mirror(pass.bit, 1),
    mirror(pass.bit, -1),
    metal,
  );

  // The hitch: the middle between the tugs, where a cart's shafts are held.
  builder.affordance({
    id: "hitch",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(rig.hitch),
    extent: null,
  });
}

/*
 * Harness leather.
 */
const LEATHER: string = "#1f1a17";

/*
 * Buckles, rings and the bit.
 */
const METAL: string = "#b9bcc0";
