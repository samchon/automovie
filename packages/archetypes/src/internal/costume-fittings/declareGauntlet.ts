import { ARMOUR_PALM_SHARE } from "./ARMOUR_PALM_SHARE";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import type { IArmourShell } from "./IArmourShell";
import { armourSleeve } from "./armourSleeve";

/** The cuff, back, mitten and thumb share a single wall gauge. */
export function declareGauntlet(fitted: boolean): IArmourShell {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const thickness = { dimension: "thickness" } as const;
  const share = (of: IArmourShell.Length, factor: number): IArmourShell.Length =>
    ({ operator: "*", left: factor, right: of });
  const cuff = share(height, 1 / 3);
  const fingers = share(height, 1 - ARMOUR_PALM_SHARE);
  const palm = share(depth, 3 / 4);
  const thumb = share(depth, 1 / 4);
  const back = share(height, ARMOUR_PALM_SHARE - 1 / 3);
  const short = (length: IArmourShell.Length): IArmourShell.Length =>
    ({ operator: "-", left: length, right: thickness });
  const halfWidth = share(width, 0.5);
  return {
    parts: [
      {
        id: "cuff",
        ...ARMOUR_PLATE,
        shape: armourSleeve(
          cuff,
          halfWidth,
          share(depth, 0.5),
          thickness,
          fitted,
        ),
      },
      box("hand", width, back, palm, thickness),
      box("fingers", width, short(fingers), palm, thickness),
      {
        id: "fingertips",
        ...ARMOUR_PLATE,
        shape: { type: "box", width, height: thickness, depth: palm },
      },
      box("thumb", halfWidth, short(cuff), thumb, thickness),
      {
        id: "thumb-tip",
        ...ARMOUR_PLATE,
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
  };
}

/** A hollow rectangular plate with both ends open along the finger. */
function box(
  id: string,
  width: IArmourShell.Length,
  height: IArmourShell.Length,
  depth: IArmourShell.Length,
  wall: IArmourShell.Length,
): IArmourShell.Part {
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
    ...ARMOUR_PLATE,
    shape: { type: "loft", closed: true, outer: section(0), inner: section(wall) },
  };
}
