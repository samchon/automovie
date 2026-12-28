import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { SPOKE_FRAMES } from "./SPOKE_FRAMES";
import { contouredRing } from "./mechanism/contouredRing";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare shared ring-and-spoke geometry with keyed spoke copies and no synthesized rolling band.
 */
export function declareSpokedRingPart(
  params: AutoMovieArchetypeWheelModule.ISpokedRingParams = {},
): IAutoMoviePartAssembly {
  const outerRadius = params.outerRadius ?? 0.35;
  const innerRadius = params.innerRadius ?? 0.31;
  const thickness = params.thickness ?? 0.04;
  const hubRadius = params.hubRadius ?? 0.05;
  const boreRadius = params.boreRadius ?? 0.015;
  const spokeCount: 4 | 6 | 8 = params.spokes ?? 6;
  const spokeSize = params.spokeSize ?? 0.02;
  const material: string = params.material ?? "wood";
  const kgPerM3 = params.densityKgPerM3 ?? 700;

  const spokeLength = difference(innerRadius, hubRadius);
  const halfThickness = scaled(0.5, thickness);
  const midRingRadius = scaled(0.5, sum(outerRadius, innerRadius));
  const rimWidth = difference(outerRadius, innerRadius);
  // Placing `inner` at `-(hubRadius + spokeLength / 2)` seats the spoke from hub wall to rim inner wall.
  const spokeInnerX = scaled(-1, sum(hubRadius, scaled(0.5, spokeLength)));

  const hubBoss: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: hubRadius, inner: boreRadius },
          { y: thickness, outer: hubRadius, inner: boreRadius },
        ],
      },
      material,
      weight: { type: "density", kgPerM3 },
    },
    ports: {
      seat: partPort([0, 0, 0], "base"),
      center: partPort([0, halfThickness, 0], "support"),
      tread: partPort([0, 0, 0], "both"),
    },
    drawing: contouredRing(0.3),
  });

  const rim: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: outerRadius, inner: innerRadius },
          { y: thickness, outer: outerRadius, inner: innerRadius },
        ],
      },
      material,
      weight: { type: "density", kgPerM3 },
    },
    ports: {
      center: partPort([0, halfThickness, 0], "base"),
      mark: partPort([outerRadius, halfThickness, 0], "support"),
    },
    sites: {
      grip: {
        frame: partFrame([0, halfThickness, 0]),
        surface: {
          type: "round",
          radius: midRingRadius,
          thickness: rimWidth,
        },
        material,
      },
    },
    drawing: params.rimDrawing ?? contouredRing(0.85),
  });

  const spoke: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: spokeLength,
        height: spokeSize,
        depth: spokeSize,
      },
      material,
      weight: { type: "density", kgPerM3 },
    },
    ports: {
      inner: partPort([spokeInnerX, 0, 0], "base"),
    },
    drawing: JOINERY_DRESSES.board,
  });

  const spokeOrientations = SPOKE_FRAMES[spokeCount];
  // Structural copies omit `copy.frame` and are placed solely by explicit `fixed` joins.
  const spokeCopies: readonly IAutoMoviePartCopy[] = spokeOrientations.map(
    (_, index: number): IAutoMoviePartCopy => ({
      key: `spoke-${index}`,
    }),
  );

  const spokeAnchor = A.frame({
    center: partPort([0, 0, 0], "base"),
    ...Object.fromEntries(
      spokeOrientations.map((xyzw, index: number) => [
        `spoke-${index}`,
        partPort([0, 0, 0], "support", xyzw),
      ]),
    ),
  });

  return A.assemble({
    base: "hubBoss",
    uses: {
      hubBoss: A.use(hubBoss),
      rim: A.use(rim),
      spokeRing: A.use(
        A.assemble({
          base: "anchor",
          uses: {
            anchor: A.use(spokeAnchor),
            spokes: A.repeat(A.use(spoke), spokeCopies),
          },
          joins: Object.fromEntries(
            spokeCopies.map(({ key }) => [
              key,
              A.fixed(A.ref("anchor", key), A.ref("spokes", "inner", key)),
            ]),
          ),
          ports: {
            center: A.ref("anchor", "center"),
          },
        }),
      ),
    },
    joins: {
      rimJoin: A.fixed(A.ref("hubBoss", "center"), A.ref("rim", "center")),
      spokesJoin: A.fixed(
        A.ref("hubBoss", "center"),
        A.ref("spokeRing", "center"),
      ),
    },
    ports: {
      seat: A.ref("hubBoss", "seat"),
      tread: A.ref("hubBoss", "tread"),
      mark: A.ref("rim", "mark"),
    },
    sites: {
      grip: A.ref("rim", "grip"),
    },
  });
}
