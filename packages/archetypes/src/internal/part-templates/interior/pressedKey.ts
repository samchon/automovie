import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * A key on an upright face toward `+Z`, which a finger presses in at the site `<name>Face`.
 *
 * @param size The width and the height of its cap, metres.
 * @param at The middle of the cap on the face that carries it.
 * @param depth How far the cap stands out, metres.
 * @param travel How far it goes in, metres.
 */
export function pressedKey(
  name: string,
  size: readonly [width: PartMeasure, height: PartMeasure],
  at: PartPoint,
  depth: PartMeasure,
  travel: PartMeasure,
): IPartMember {
  const [x, y, z] = at;
  const face: PartPoint = [x, y, plus(z, depth)];
  return {
    joint: { type: "slide", at: face, turn: facing("-z"), range: [0, travel] },
    solids: {
      cap: boxSolid("abs", [...size, depth], [x, y, plus(z, times(0.5, depth))], heft(0.003)),
    },
    sites: { [`${name}Face`]: padContact(size, face, facing("+z")) },
  };
}
