import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeRunningWheel } from "../../../templates/vehicles/AutoMovieArchetypeRunningWheel";
import { sum } from "../transport/authored-measures/sum";
import { sidesAlike } from "../transport/contact-surfaces/sidesAlike";
import { zeroOffset } from "../transport/vehicle-structures/zeroOffset";
import { PART_FRAMES } from "../transport/part-templates/PART_FRAMES";
import { asPartUse } from "../transport/part-templates/asPartUse";
import { EASED_ROD } from "../transport/part-templates/mechanism/EASED_ROD";
import { partPort } from "../transport/part-templates/partPort";

/**
 * Declare a bounded steering helm reusing spoked-ring geometry with zero rolling bands.
 */
export function declareHelmPart(
  params: AutoMovieArchetypeWheelModule.IHelmParams = {},
): IAutoMoviePartAssembly {
  const columnHeight = params.columnHeight ?? 0.9;
  const columnRadius = params.columnRadius ?? 0.04;
  const range = params.range ?? ([-540, 540] as const);
  const material: string = params.material ?? "steel";
  const wheelUse =
    params.wheel !== undefined
      ? asPartUse(params.wheel)
      : AutoMovieArchetypePart.use(AutoMovieArchetypeRunningWheel.spokedRing());

  const column: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: columnRadius, inner: 0 },
          { y: columnHeight, outer: columnRadius, inner: 0 },
        ],
      },
      material,
      weight: { type: "density", kgPerM3: 7850 },
    },
    ports: {
      foot: partPort([0, 0, 0], "base"),
      shaft: partPort([0, columnHeight, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    },
    drawing: EASED_ROD,
  });

  return AutoMovieArchetypePart.assemble({
    base: "column",
    uses: {
      column: AutoMovieArchetypePart.use(column),
      wheel: wheelUse,
    },
    joins: {
      steer: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("column", "shaft"), AutoMovieArchetypePart.ref("wheel", "seat"), range),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("column", "foot"),
      mark: AutoMovieArchetypePart.ref("wheel", "mark"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("wheel", "grip"),
    },
    controls: {
      steer: { joint: "steer" },
    },
    rig: {
      symmetries: [{
        ...sidesAlike([], "x", [{ of: "steer" }])[0]!,
        enabled: zeroOffset<string>(sum<string>(range[0], range[1])),
      }],
    },
  });
}
