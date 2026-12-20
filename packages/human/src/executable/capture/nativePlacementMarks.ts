import type { IAutoMovieMark } from "@automovie/interface";

import type { IHumanNeutralAssembly } from "../../internal/native-body/placement/IHumanNeutralAssembly";

/** The segment hierarchy placing the native sketches, including mirrored limbs. */
export function nativePlacementMarks(
  person: string,
  neutral: IHumanNeutralAssembly,
): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  for (const { name, parent } of neutral.table.chain) {
    if (parent === null) continue;
    const a = neutral.reference.get(parent)!.origin;
    const b = neutral.reference.get(name)!.origin;
    for (const sign of a[2] === 0 && b[2] === 0 ? [1] : [1, -1])
      marks.push({
        path: `${person}/placement/${name}${sign === 1 ? "" : ".mirror"}`,
        kind: "placement",
        label: "Native placement segment",
        anchor: person,
        color: 0x1857bf,
        flagged: false,
        shape: {
          type: "polyline",
          closed: false,
          points: [a, b].flatMap(([x, y, z]) => [x / 1000, y / 1000, sign * z / 1000]),
        },
      });
  }
  return marks;
}
