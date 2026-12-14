import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArchetypeBuilderTypesOptions } from "../model-assembly/IArchetypeBuilderTypesOptions";
import { SIEGE_ARM_ESTIMATES } from "./SIEGE_ARM_ESTIMATES";
import { SIEGE_STRUCTURE_ARM_PARTS } from "./SIEGE_STRUCTURE_ARM_PARTS";
import { SIEGE_STRUCTURE_PIN_PARTS } from "./SIEGE_STRUCTURE_PIN_PARTS";
import { SIEGE_STRUCTURE_WINCH_PARTS } from "./SIEGE_STRUCTURE_WINCH_PARTS";
import type { SiegeArmBuilder } from "./SiegeArmBuilder";
import type { SiegeArmDrawn } from "./SiegeArmDrawn";
import { boxSiegeClearance } from "./boxSiegeClearance";
import { cylinderSiegeClearance } from "./cylinderSiegeClearance";
import { laySiegeStructure } from "./laySiegeStructure";
import { minimumSiegeClearance } from "./minimumSiegeClearance";
import { radiusSiegeStructure } from "./radiusSiegeStructure";

/**
 * Lay the frame and the arm, its counterweight and the contacts.
 *
 * @param builder The engine under construction.
 * @param d The engine's dimensions.
 * @param counterweight Whether the arm carries a hanging counterweight (a
 *   trebuchet) or a cup at the long end (a mangonel).
 */
export function laySiegeArm(
  builder: SiegeArmBuilder,
  d: SiegeArmDrawn,
  counterweight: boolean,
): void {
  const wood: IArchetypeBuilderTypesOptions = { color: "#6b5a3e" };
  const axle: number = d.axleHeight!;
  const width: number = d.frameWidth!;
  const long: number = d.armLength!;
  const short: number = d.shortArm!;
  const radius: number = radiusSiegeStructure(d, SIEGE_ARM_ESTIMATES);
  floor(
    "base",
    boxSiegeClearance(
      AutoMovieCoreVector3.create(0, SIEGE_ARM_ESTIMATES.beam / 2, 0),
      AutoMovieCoreVector3.create(width, SIEGE_ARM_ESTIMATES.beam, long),
      0,
      0,
      0,
    ),
  );
  builder.box(
    "base",
    AutoMovieCoreVector3.create(width, SIEGE_ARM_ESTIMATES.beam, long),
    AutoMovieCoreVector3.create(0, SIEGE_ARM_ESTIMATES.beam / 2, 0),
    wood,
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    floor(
      `post-${side}`,
      boxSiegeClearance(
        AutoMovieCoreVector3.create((sign * width) / 2, axle / 2, 0),
        AutoMovieCoreVector3.create(
          SIEGE_ARM_ESTIMATES.post,
          axle,
          SIEGE_ARM_ESTIMATES.post,
        ),
        0,
        0,
        0,
      ),
    );
    builder.box(
      `post-${side}`,
      AutoMovieCoreVector3.create(
        SIEGE_ARM_ESTIMATES.post,
        axle,
        SIEGE_ARM_ESTIMATES.post,
      ),
      AutoMovieCoreVector3.create((sign * width) / 2, axle / 2, 0),
      wood,
    );
  }
  floor(
    "arm",
    cylinderSiegeClearance(
      AutoMovieCoreVector3.create(0, axle, -short),
      AutoMovieCoreVector3.create(0, axle, long),
      radius,
      axle,
      -d.cocked!,
      d.reach!,
    ),
  );
  builder.rod(
    "arm",
    radius,
    AutoMovieCoreVector3.create(0, axle, -short),
    AutoMovieCoreVector3.create(0, axle, long),
    wood,
  );
  const pin: IAutoMovieVector3 = AutoMovieCoreVector3.create(0, axle, -short);
  if (counterweight) {
    floor(
      "counterweight",
      minimumSiegeClearance(
        axle - SIEGE_ARM_ESTIMATES.box,
        0,
        -short,
        -d.cocked!,
        d.reach!,
      ),
    );
    builder.box(
      "counterweight",
      AutoMovieCoreVector3.create(
        SIEGE_ARM_ESTIMATES.box,
        SIEGE_ARM_ESTIMATES.box,
        SIEGE_ARM_ESTIMATES.box,
      ),
      AutoMovieCoreVector3.create(
        0,
        axle - SIEGE_ARM_ESTIMATES.box / 2,
        -short,
      ),
      { color: "#5a5a5a" },
    );
  }
  builder.affordance({
    id: "arm",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, axle, 0),
      AutoMovieCoreVector3.create(-1, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: d.reach!,
    // A traction engine's arm starts level, so it has no travel below level.
    ...(d.cocked! > 0 ? { reverse: d.cocked! } : {}),
    parts: [
      ...SIEGE_STRUCTURE_ARM_PARTS,
      ...(counterweight ? ["counterweight-axle"] : []),
    ],
  });
  if (counterweight)
    builder.affordance({
      id: "counterweight",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        pin,
        AutoMovieCoreVector3.create(-1, 0, 0),
        AutoMovieCoreVector3.create(0, 0, 1),
      ),
      extent: null,
      travel: d.cocked!,
      reverse: d.reach!,
      parts: ["counterweight"],
      rides: "arm",
      follows: { type: "ratio", id: "arm", ratio: -1 },
    });
  builder.affordance({
    id: "pouch",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, axle + radius, long),
    ),
    extent: null,
    rides: "arm",
  });
  builder.affordance({
    id: "pin",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, SIEGE_ARM_ESTIMATES.beam, long),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: SIEGE_ARM_ESTIMATES.pin.aperture,
    length: SIEGE_ARM_ESTIMATES.pin.length,
    travel: SIEGE_ARM_ESTIMATES.pin.pull,
    parts: [...SIEGE_STRUCTURE_PIN_PARTS],
  });
  builder.affordance({
    id: "winch",
    kind: "crank",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(
        width / 2 + SIEGE_ARM_ESTIMATES.post,
        SIEGE_ARM_ESTIMATES.winch,
        0,
      ),
      AutoMovieCoreVector3.create(1, 0, 0),
      AutoMovieCoreVector3.create(0, 1, 0),
    ),
    extent: null,
    radius: d.winchRadius!,
    // A windlass's drum turns without a stop, so the crank states no travel: it follows the arm both ways.
    follows: { type: "ratio", id: "arm", ratio: -d.winchRatio! },
    parts: [...SIEGE_STRUCTURE_WINCH_PARTS],
  });
  builder.affordance({
    id: "frame",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, SIEGE_ARM_ESTIMATES.beam, 0),
    ),
    extent: null,
    width,
    depth: long,
  });
  laySiegeStructure(builder, d, SIEGE_ARM_ESTIMATES, counterweight, radius);

  /**
   * Admit the whole solid; the ground remains model Y zero.
   */
  function floor(id: string, minimum: number): void {
    if (minimum < 0)
      throw new RangeError(`Siege ${id} cannot clear the declared floor`);
  }
}
