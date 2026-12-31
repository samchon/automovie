import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSeatbeltTongue } from "../../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

/**
 * Declare a steel plate in the plane of `X` and `Y` with its blade down from the origin, a slot
 * for the webbing above and a grip moulded round it between them.
 */
export function declareSeatbeltTonguePart(
  params: AutoMovieArchetypeSeatbeltTongue.IPartParams = {},
): IAutoMoviePartAssembly {
  const { drawings, ...stated } = params;
  const size = sized<AutoMovieArchetypeSeatbeltTongue.Dimension>(AutoMovieArchetypeSeatbeltTongue.REFERENCE, stated);
  const { width, slotHeight, slotRib, bladeLength, gripHeight, gripThickness } = size;
  const slot: PartMeasure = plus(gripHeight, slotRib);
  const top: PartMeasure = plus(slot, slotHeight, slotRib);
  const window: PartMeasure = minus(size.windowRib, bladeLength);
  const head: PartMeasure = times(0.5, width);
  const blade: PartMeasure = times(0.5, size.bladeWidth);
  const corner = (x: PartMeasure, y: PartMeasure) => ({ x, y });
  /** An opening through the middle of the plate between two heights. */
  const opening = (across: PartMeasure, low: PartMeasure, high: PartMeasure) => [
    corner(times(-0.5, across), low),
    corner(times(0.5, across), low),
    corner(times(0.5, across), high),
    corner(times(-0.5, across), high),
  ];
  const mouth: PartPoint = [0, plus(slot, times(0.5, slotHeight)), 0];
  const [away, through] = [facing("+y", "+z"), facing("+z", "+y")];
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          plate: {
            material: "steel",
            at: [0, 0, 0],
            shape: {
              type: "extrusion",
              outer: [
                corner(times(-1, blade), times(-1, bladeLength)),
                corner(blade, times(-1, bladeLength)),
                corner(blade, 0),
                corner(head, 0),
                corner(head, top),
                corner(times(-1, head), top),
                corner(times(-1, head), 0),
                corner(times(-1, blade), 0),
              ],
              holes: [
                opening(size.slotWidth, slot, plus(slot, slotHeight)),
                opening(size.windowWidth, window, plus(window, size.windowHeight)),
              ],
              depth: size.thickness,
            },
            // The plate weighs over twice the plastic round it.
            ...heft(5),
          },
          grip: boxSolid(
            "abs",
            [width, gripHeight, gripThickness],
            [0, times(0.5, gripHeight), 0],
            heft(2),
          ),
        },
        sites: {
          tip: pointContact([0, 0, 0], away),
          mouth: pointContact(mouth, through),
          grip: ledgeContact(gripHeight, gripThickness, [0, times(0.5, gripHeight), 0], through),
        },
        ports: {
          tip: { at: [0, 0, 0], turn: away, accepts: "both" },
          mouth: { at: mouth, turn: through, accepts: "both" },
        },
      },
    },
    totalKg: size.mass,
    drawings,
  });
}
