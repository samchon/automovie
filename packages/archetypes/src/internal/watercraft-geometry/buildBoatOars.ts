import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_OARS_ARC } from "./BOAT_OARS_ARC";
import { BOAT_OARS_BLADE_PAINT } from "./BOAT_OARS_BLADE_PAINT";
import { BOAT_OARS_GRIP } from "./BOAT_OARS_GRIP";
import { BOAT_OARS_HANDLE } from "./BOAT_OARS_HANDLE";
import { BOAT_OARS_LOOM } from "./BOAT_OARS_LOOM";
import { BOAT_OARS_THICKNESS } from "./BOAT_OARS_THICKNESS";
import { BOAT_OARS_WOOD } from "./BOAT_OARS_WOOD";
import type { IBoatOarsGeometry } from "./IBoatOarsGeometry";
import { geometryBoatOars } from "./geometryBoatOars";

/**
 * Add both oars in their oarlocks, at rest: square to the boat, the blades at
 * their working depth.
 *
 * @param builder The rowboat under construction.
 * @param d The drawn dimensions.
 */
export function buildBoatOars(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>,
): void {
  const g: IBoatOarsGeometry = geometryBoatOars(d);
  const rest: number = g.rest * AutoMovieArchetypeUnits.DEGREE;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      (sign * g.span) / 2,
      g.pivot,
      0,
    );
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * Math.cos(rest),
      -Math.sin(rest),
      0,
    );
    function at(s: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineVector3.scale(out, s),
      );
    }
    const loom: string = `oar-${side}`;
    const blade: string = `blade-${side}`;
    const grip: string = `grip-${side}`;
    builder.rod(
      loom,
      BOAT_OARS_LOOM / 2,
      at(-g.inboard + BOAT_OARS_GRIP),
      at(g.outboard - d.bladeLength!),
      { color: BOAT_OARS_WOOD, surface: "wood" },
    );
    builder.rod(
      grip,
      BOAT_OARS_HANDLE / 2,
      at(-g.inboard),
      at(-g.inboard + BOAT_OARS_GRIP),
      {
        color: BOAT_OARS_WOOD,
        surface: "wood",
      },
    );
    builder.box(
      blade,
      AutoMovieEngineVector3.create(d.bladeLength!, d.bladeWidth!, BOAT_OARS_THICKNESS),
      at(g.outboard - d.bladeLength! / 2),
      {
        color: BOAT_OARS_BLADE_PAINT,
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
          { x: 0, y: 0, z: 1 },
)(
          -sign * g.rest,
        ),
      },
    );
    builder.affordance({
      id: `${side}Oarlock`,
      kind: "wheel",
      frame: AutoMovieArchetypeFrame.facing(
        pivot,
        AutoMovieEngineVector3.create(0, -sign, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      travel: BOAT_OARS_ARC.catch,
    });
    builder.affordance({
      id: `${side}Oar`,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        pivot,
        AutoMovieEngineVector3.create(0, 0, sign),
        AutoMovieEngineVector3.create(sign, 0, 0),
      ),
      extent: null,
      travel: g.clear,
      parts: [loom, grip, blade],
      rides: `${side}Oarlock`,
    });
    builder.affordance({
      id: `${side}Handle`,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        at(-g.inboard + BOAT_OARS_GRIP / 2),
        AutoMovieEngineVector3.create(sign * Math.sin(rest), Math.cos(rest), 0),
        out,
      ),
      extent: null,
      grip: "power",
      aperture: BOAT_OARS_HANDLE,
      length: BOAT_OARS_GRIP,
      rides: `${side}Oar`,
    });
  }
}
