import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSleeve } from "../../models/gym/AutoMovieArchetypeSleeve";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partPort } from "./partPort";

/**
 * Declare a rotating barbell sleeve accepting fixed installed plates and exposing the next mount frame.
 */
export function declareSleevePart(
  params: AutoMovieArchetypeSleeve.ISleeveParams,
): IAutoMoviePartAssembly {
  const sleeveRadius = scaled(0.5, params.diameter);
  const pilotFit =
    params.fit ??
    ({
      spec: params.fitSpec ?? "olympic-sleeve",
      radius: sleeveRadius,
      clearance: params.clearance ?? [0, 0.002],
    } as const);

  const bearing = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support"),
  });

  const body = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: sleeveRadius, inner: 0 },
          { y: params.length, outer: sleeveRadius, inner: 0 },
        ],
      },
      material: params.material ?? "steel",
      weight: params.weight ?? { type: "measured", kg: params.kg },
    },
    ports: {
      pivot: partPort([0, 0, 0], "base"),
      mount: partPort([0, params.collarWidth, 0], "support", PART_FRAMES.IDENTITY, pilotFit),
      end: partPort([0, params.length, 0], "support"),
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    bearing: AutoMovieArchetypePart.use(bearing),
    body: AutoMovieArchetypePart.use(body),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    spin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("bearing", "axle"),
      AutoMovieArchetypePart.ref("body", "pivot"),
      params.spinRange ?? "endless",
    ),
  };

  let nextMount = AutoMovieArchetypePart.ref("body", "mount");
  for (const plate of params.plates ?? []) {
    uses[plate.key] = asPartUse(plate.part);
    joins[`install-${plate.key}`] = AutoMovieArchetypePart.fixed(
      nextMount,
      AutoMovieArchetypePart.ref(plate.key, "base"),
    );
    nextMount = AutoMovieArchetypePart.ref(plate.key, "next");
  }

  return AutoMovieArchetypePart.assemble({
    base: "bearing",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("bearing", "base"),
      mount: nextMount,
      end: AutoMovieArchetypePart.ref("body", "end"),
    },
    controls: {
      spin: { joint: "spin" },
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
