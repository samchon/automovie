import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSiegeEngine } from "../../../weapons/AutoMovieArchetypeSiegeEngine";
import * as SiegeClearance from "../SiegeClearance";
import * as SiegeStructure from "../SiegeStructure";

import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * Lay the frame and the arm, its counterweight and the contacts.
 * Parameter builder: The engine under construction.
 * Parameter d: The engine's dimensions.
 * Parameter counterweight: Whether the arm carries a hanging counterweight (a
 * trebuchet) or a cup at the long end (a mangonel).
 */
export function lay(
  builder: Builder,
  d: Drawn,
  counterweight: boolean,
): void {
  const wood: ILayWood = { color: "#6b5a3e" };
  const axle: number = d.axleHeight!;
  const width: number = d.frameWidth!;
  const long: number = d.armLength!;
  const short: number = d.shortArm!;
  const radius: number = SiegeStructure.radius(d, ESTIMATES);
  floor(
    "base",
    SiegeClearance.box(
      AutoMovieEngineVector3.create(0, ESTIMATES.beam / 2, 0),
      AutoMovieEngineVector3.create(width, ESTIMATES.beam, long),
      0,
      0,
      0,
    ),
  );
  builder.box(
    "base",
    AutoMovieEngineVector3.create(width, ESTIMATES.beam, long),
    AutoMovieEngineVector3.create(0, ESTIMATES.beam / 2, 0),
    wood,
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    floor(
      `post-${side}`,
      SiegeClearance.box(
        AutoMovieEngineVector3.create((sign * width) / 2, axle / 2, 0),
        AutoMovieEngineVector3.create(ESTIMATES.post, axle, ESTIMATES.post),
        0,
        0,
        0,
      ),
    );
    builder.box(
      `post-${side}`,
      AutoMovieEngineVector3.create(ESTIMATES.post, axle, ESTIMATES.post),
      AutoMovieEngineVector3.create((sign * width) / 2, axle / 2, 0),
      wood,
    );
  }
  floor(
    "arm",
    SiegeClearance.cylinder(
      AutoMovieEngineVector3.create(0, axle, -short),
      AutoMovieEngineVector3.create(0, axle, long),
      radius,
      axle,
      -d.cocked!,
      d.reach!,
    ),
  );
  builder.rod(
    "arm",
    radius,
    AutoMovieEngineVector3.create(0, axle, -short),
    AutoMovieEngineVector3.create(0, axle, long),
    wood,
  );
  const pin: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    axle,
    -short,
  );
  if (counterweight) {
    floor(
      "counterweight",
      SiegeClearance.minimum(
        axle - ESTIMATES.box,
        0,
        -short,
        -d.cocked!,
        d.reach!,
      ),
    );
    builder.box(
      "counterweight",
      AutoMovieEngineVector3.create(
        ESTIMATES.box,
        ESTIMATES.box,
        ESTIMATES.box,
      ),
      AutoMovieEngineVector3.create(0, axle - ESTIMATES.box / 2, -short),
      { color: "#5a5a5a" },
    );
  }
  builder.affordance({
    id: "arm",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axle, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: d.reach!,
    // A traction engine's arm starts level, so it has no travel below level.
    ...(d.cocked! > 0 ? { reverse: d.cocked! } : {}),
    parts: [
      ...SiegeStructure.ARM_PARTS,
      ...(counterweight ? ["counterweight-axle"] : []),
    ],
  });
  if (counterweight)
    builder.affordance({
      id: "counterweight",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        pin,
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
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
      AutoMovieEngineVector3.create(0, axle + radius, long),
    ),
    extent: null,
    rides: "arm",
  });
  builder.affordance({
    id: "pin",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, ESTIMATES.beam, long),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: ESTIMATES.pin.aperture,
    length: ESTIMATES.pin.length,
    travel: ESTIMATES.pin.pull,
    parts: [...SiegeStructure.PIN_PARTS],
  });
  builder.affordance({
    id: "winch",
    kind: "crank",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        width / 2 + ESTIMATES.post,
        ESTIMATES.winch,
        0,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    radius: d.winchRadius!,
    // A windlass's drum turns without a stop, so the crank states no travel: it follows the arm both ways.
    follows: { type: "ratio", id: "arm", ratio: -d.winchRatio! },
    parts: [...SiegeStructure.WINCH_PARTS],
  });
  builder.affordance({
    id: "frame",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, ESTIMATES.beam, 0),
    ),
    extent: null,
    width,
    depth: long,
  });
  SiegeStructure.lay(builder, d, ESTIMATES, counterweight, radius);

  /*
   * Admit the whole solid; the ground remains model Y zero.
   */
  function floor(id: string, minimum: number): void {
    if (minimum < 0)
      throw new RangeError(`Siege ${id} cannot clear the declared floor`);
  }
}

interface ILayWood {
  color: string;
}

/*
 * A siege engine under construction.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeSiegeEngine.Affordance,
  AutoMovieArchetypeSiegeEngine.Dimension
>;
