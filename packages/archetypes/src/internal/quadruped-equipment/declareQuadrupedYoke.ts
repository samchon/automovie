import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import { sizeQuadrupedBody } from "../quadruped-anatomy/sizeQuadrupedBody";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IDeclareQuadrupedEquipmentProps } from "./IDeclareQuadrupedEquipmentProps";
import { QUADRUPED_EQUIPMENT_WOOD } from "./QUADRUPED_EQUIPMENT_WOOD";
import { declareQuadrupedHook } from "./declareQuadrupedHook";

/**
 * A crossbeam over the neck with its hitch hook ahead, borne by a rail along
 * the crest.
 *
 * The rail lies on the neck. The beam and the hook keep the authored clearance
 * from the neck under the hook's front and from the back.
 */
export function declareQuadrupedYoke(
  { body, withers, girth }: IDeclareQuadrupedEquipmentProps,
  yoke: Readonly<AutoMovieArchetypeQuadrupedEquipment.IYoke>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { back, neck, neckRadius } = sizeQuadrupedBody({
    body,
    withers,
    girth,
  });
  const { radius, clearance, neckAt, hook } = yoke;
  const { poll } = body.head;
  // The neck's own slope and length, from its root to the poll.
  const slope: number =
    "length" in poll
      ? poll.pitch * AutoMovieArchetypeUnits.DEGREE
      : Math.atan2(poll.rise + body.neck.root, poll.ahead);
  const length: number =
    withers *
    ("length" in poll
      ? poll.length
      : Math.hypot(poll.rise + body.neck.root, poll.ahead));
  const front: number = radius + hook.opening + 4 * hook.radius;
  const lift: number =
    (neckRadius + clearance + Math.abs(Math.sin(slope)) * front) /
      Math.cos(slope) +
    radius;
  const y: number = Math.max(
    neck.y + neckAt * Math.sin(slope) + lift,
    back + radius + clearance,
  );
  const z: number = neck.z + neckAt * Math.cos(slope);
  const crest = { z: -neckRadius - radius };
  const bars = declareBars(
    [
      {
        id: "yoke-beam",
        from: { part: null, offset: { x: -yoke.width / 2, y, z } },
        to: { part: null, offset: { x: yoke.width / 2, y, z } },
      },
      {
        id: "yoke-bearing",
        from: {
          part: "neck",
          align: { y: "min" },
          offset: { ...crest, y: Math.max(0, neckAt - radius) },
        },
        to: {
          part: "neck",
          align: { y: "min" },
          offset: { ...crest, y: Math.min(length, neckAt + radius) },
        },
      },
      {
        id: "yoke-bearing-link",
        from: { part: "yoke-bearing" },
        to: { part: "yoke-beam" },
      },
    ].map((bar) => ({ ...bar, radius, color: QUADRUPED_EQUIPMENT_WOOD })),
  );
  const hitch = declareQuadrupedHook(
    "yoke-hitch",
    "hitch",
    hook,
    { part: "yoke-beam" },
    { x: 0, y, z: z + radius + hook.opening / 2 + 2 * hook.radius },
  );
  const parts = [...bars, ...hitch.parts];
  return {
    parts,
    sites: hitch.sites,
    carried: { neck: parts.map(({ id }) => id) },
  };
}
