import type { IAssemblyContactRelation } from "../model-assembly/IAssemblyContactRelation";
import { TABLE_ALTAR_PEDESTAL } from "./TABLE_ALTAR_PEDESTAL";
import { TABLE_BANDS } from "./TABLE_BANDS";
import { TABLE_LEG_INSET } from "./TABLE_LEG_INSET";
import { TABLE_LEG_RADIUS } from "./TABLE_LEG_RADIUS";
import type { TABLE_SOLIDS } from "./TABLE_SOLIDS";

import { TABLE_LEGS } from "./TABLE_LEGS";

/** Leg ends touch the slab on their capsule collider. Box supports use solid faces. */
export function createTableContactRelations(): Readonly<Record<
  keyof typeof TABLE_SOLIDS, readonly IAssemblyContactRelation[]
>> {
  function block(b: string): IAssemblyContactRelation {
    return { a: "top", b, surface: "solid", type: "join", inset: 0 };
  }

  function legs(span: number): readonly IAssemblyContactRelation[] {
    const minimum: number = span - 2 * (TABLE_LEG_INSET + TABLE_LEG_RADIUS);
    const rows: IAssemblyContactRelation[] = TABLE_LEGS.map(
      ({ part }): IAssemblyContactRelation =>
        ({ a: "top", b: part, surface: "collider", type: "join", inset: 0 }),
    );
    // Edge neighbours share one signed coordinate. Emit the two rows
    // before the two columns, preserving declaration order within each.
    for (const axis of ["z", "x"] as const)
      for (const [i, a] of TABLE_LEGS.entries())
        for (let j: number = i + 1; j < TABLE_LEGS.length; ++j) {
          const b: (typeof TABLE_LEGS)[number] = TABLE_LEGS[j]!;
          if (a[axis] === b[axis])
            rows.push({ a: a.part, b: b.part, surface: "collider", type: "clearance", minimum });
        }
    return rows;
  }

  // Use the smallest admitted span per structural arm. Only the pupil
  // desk has the thin slab. An altar uses a fixed width share at each end.
  const length: number = TABLE_BANDS.altar.length.minimum;
  return {
    dining: legs(Math.min(
      ...(["coffee", "dining", "desk", "workbench"] as const).flatMap(
        (kind): number[] => [TABLE_BANDS[kind].length.minimum, TABLE_BANDS[kind].depth.minimum],
      ),
    )),
    pupilDesk: legs(TABLE_BANDS.pupilDesk.depth.minimum),
    altar: [
      block("pedestal-left"),
      block("pedestal-right"),
      {
        a: "pedestal-left", b: "pedestal-right", surface: "solid", type: "clearance",
        minimum: length - 2 * (length * TABLE_ALTAR_PEDESTAL.width + TABLE_LEG_INSET),
      },
    ],
    bar: [block("base")],
    counter: [block("base")],
  };
}
