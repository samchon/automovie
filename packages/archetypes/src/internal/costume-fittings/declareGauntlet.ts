import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { difference } from "../authored-measures/difference";
import type { IArmourShell } from "./IArmourShell";
import { armourSleeve } from "./armourSleeve";

/**
 * The cuff, back, mitten and thumb share a single wall gauge. The mitten and the
 * thumb bend toward the palm, `-X` on a left hand and `+X` on a right one.
 *
 * A staging bends `fingers` and `thumb` with the bones of
 * `GAUNTLET_FINGER_BONES` of the hand that wears it.
 */
export function declareGauntlet(
  fitted: boolean,
  right: boolean,
  { facet, hand }: AutoMovieArchetypeArmour.IBuild,
  color: string,
): IArmourShell {
  const plate = { color, surface: "steel" } as const;
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const thickness = { dimension: "thickness" } as const;
  const share = (
    of: IArmourShell.Length,
    factor: IArmourShell.Length,
  ): IArmourShell.Length =>
    ({ operator: "*", left: factor, right: of });
  const cuff = share(height, hand.cuff);
  const fingers = share(height, difference<IArmourShell.Dimension>(1, hand.palm));
  const palm = share(depth, hand.depth);
  const thumb = share(depth, difference<IArmourShell.Dimension>(1, hand.depth));
  const back = share(height, difference<IArmourShell.Dimension>(hand.palm, hand.cuff));
  const palmSide = right ? "max" : "min";
  const facing = {
    out: { x: 0, y: 0, z: right ? 1 : -1 },
    along: { x: 1, y: 0, z: 0 },
  };
  const short = (length: IArmourShell.Length): IArmourShell.Length =>
    ({ operator: "-", left: length, right: thickness });
  const halfWidth = share(width, 0.5);
  return {
    parts: [
      {
        id: "cuff",
        ...plate,
        shape: armourSleeve(
          cuff,
          halfWidth,
          share(depth, 0.5),
          thickness,
          facet,
          fitted,
        ),
      },
      { ...plate, ...box("hand", width, back, palm, thickness) },
      { ...plate, ...box("fingers", width, short(fingers), palm, thickness) },
      {
        id: "fingertips",
        ...plate,
        shape: { type: "box", width, height: thickness, depth: palm },
      },
      {
        ...plate,
        ...box(
          "thumb",
          halfWidth,
          short(share(height, hand.thumb)),
          thumb,
          thickness,
        ),
      },
      {
        id: "thumb-tip",
        ...plate,
        shape: {
          type: "box",
          width: halfWidth,
          height: thickness,
          depth: thumb,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: share(height, 0.5) } },
        child: { part: "cuff", align: { y: "max" } },
      },
      {
        parent: {
          part: "cuff",
          align: { y: "min" },
          offset: { z: share(thumb, -0.5) },
        },
        child: { part: "hand", align: { y: "max" } },
      },
      {
        parent: { part: "hand", align: { y: "min" } },
        child: { part: "fingers", align: { y: "max" } },
      },
      {
        parent: { part: "fingers", align: { y: "min" } },
        child: { part: "fingertips", align: { y: "max" } },
      },
      {
        parent: { part: "hand", align: { y: "max", z: "max" } },
        child: { part: "thumb", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "thumb", align: { y: "min" } },
        child: { part: "thumb-tip", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "fingers",
        kind: "hinge",
        at: { part: "hand", align: { x: palmSide, y: "min" }, facing },
        travel: hand.fingerBend,
        carries: ["fingers", "fingertips"],
      },
      {
        id: "thumb",
        kind: "hinge",
        at: { part: "thumb", align: { x: palmSide, y: "max" }, facing },
        travel: hand.thumbBend,
        carries: ["thumb", "thumb-tip"],
        rides: null,
      },
    ],
  };
}

/** The form of a hollow rectangular plate, both ends open along the finger. */
function box(
  id: string,
  width: IArmourShell.Length,
  height: IArmourShell.Length,
  depth: IArmourShell.Length,
  wall: IArmourShell.Length,
): Pick<IArmourShell.Part, "id" | "shape"> {
  const x = { operator: "*", left: 0.5, right: width } as const;
  const z = { operator: "*", left: 0.5, right: depth } as const;
  const section = (inset: IArmourShell.Length) =>
    [-0.5, 0.5].map((vertical) =>
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([side, end]) => ({
        x: { operator: "*", left: side!, right: { operator: "-", left: x, right: inset } },
        y: { operator: "*", left: vertical, right: height },
        z: { operator: "*", left: end!, right: { operator: "-", left: z, right: inset } },
      } as const)),
    );
  return {
    id,
    shape: {
      type: "loft",
      closed: true,
      outer: section(0),
      inner: section(wall),
    },
  };
}
