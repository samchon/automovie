import type { IPartJoint } from "../mechanism/IPartJoint";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { roundContact } from "../mechanism/roundContact";
import { tubeSolid } from "../mechanism/tubeSolid";

/**
 * A knob on an upright face toward `+Z`. Its pointer stands up at 0 and turns toward `-X`.
 *
 * @param name The name of its joint. Fingers close on `<name>Face`.
 * @param root The middle of the knob on the face that carries it.
 * @param knob Its radius and length, metres, and its pointer, whose width and height are shares
 *   of the radius.
 */
export function turnedKnob(
  name: string,
  root: PartPoint,
  knob: Readonly<{
    radius: number;
    length: number;
    mark: Readonly<{ width: number; height: number; depth: number }>;
  }>,
  range: IPartJoint["range"],
): IPartMember {
  const [x, y, z] = root;
  const { radius, length, mark } = knob;
  const face: PartMeasure = plus(z, length);
  return {
    joint: { type: "hinge", at: [x, y, face], turn: facing("+z", "+y"), range },
    solids: {
      knob: tubeSolid("abs", [radius, 0], length, root, { turn: facing("+z"), ...heft(0.04) }),
      mark: boxSolid(
        "abs",
        [times(mark.width, radius), times(mark.height, radius), mark.depth],
        // It ends at the rim.
        [x, plus(y, times(minus(1, times(0.5, mark.height)), radius)), plus(face, times(0.5, mark.depth))],
        heft(0.001),
      ),
    },
    sites: { [`${name}Face`]: roundContact(radius, [x, y, face], facing("+z", "+y")) },
  };
}
