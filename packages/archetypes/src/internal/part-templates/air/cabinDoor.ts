import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import type { ICabinDoor } from "./ICabinDoor";

/** A half-glazed door that a positive turn swings out about its front edge. */
export function cabinDoor(door: ICabinDoor): IPartMember {
  const { name, sign, half, skin, front, width, low, waist, high, play, glass, handle } = door;
  const rear: PartMeasure = minus(front, width);
  const middle: PartMeasure = times(0.5, plus(rear, front));
  const plate: PartMeasure = times(sign, minus(half, times(0.5, skin)));
  const inside: PartMeasure = minus(half, skin);
  const grasp = (face: PartMeasure, toward: number): PartPoint => [
    times(sign, plus(face, times(times(0.5, toward), handle.proud))),
    minus(waist, handle.below),
    plus(rear, handle.ahead),
  ];
  const lever = (at: PartPoint) =>
    boxSolid("aluminium", [handle.proud, handle.height, handle.length], at, heft(0.2));
  return {
    joint: {
      type: "hinge",
      at: [times(sign, half), times(0.5, plus(low, high)), minus(front, play)],
      turn: facing(sign === 1 ? "-y" : "+y", "-z"),
      range: [0, door.swing],
    },
    solids: {
      leaf: boxSolid(
        "aluminium",
        [skin, minus(waist, low, play), minus(width, times(2, play))],
        [plate, times(0.5, plus(low, play, waist)), middle],
        heft(5),
      ),
      window: boxSolid(
        "acrylic",
        [glass, minus(high, waist, play), minus(width, times(2, play))],
        [plate, times(0.5, minus(plus(waist, high), play)), middle],
        { ...heft(2), ...CLEAR_PANE },
      ),
      handle: lever(grasp(half, 1)),
      pull: lever(grasp(inside, -1)),
    },
    sites: {
      [`${name}Grip`]: gripContact(
        handle.length,
        times(0.5, handle.height),
        grasp(half, 1),
        facing(sign === 1 ? "+x" : "-x", "+z"),
      ),
      [`${name}Pull`]: gripContact(
        handle.length,
        times(0.5, handle.height),
        grasp(inside, -1),
        facing(sign === 1 ? "-x" : "+x", "+z"),
      ),
    },
  };
}
