import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { contouredRing } from "./mechanism/contouredRing";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";
import { turnedFrame } from "./turnedFrame";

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

  const hubBoss: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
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

  const rim: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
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

  const spoke: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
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

  // Keep the public radial keys on the anchor. Geometry turns each port about the axle.
  const pitch = quotient<never>(360, spokeCount);
  const key = "spoke-{spoke}";
  const spokeAnchor = AutoMovieArchetypePart.frame({ center: partPort([0, 0, 0], "base") });

  return AutoMovieArchetypePart.assemble({
    base: "hubBoss",
    uses: {
      hubBoss: AutoMovieArchetypePart.use(hubBoss),
      rim: AutoMovieArchetypePart.use(rim),
      spokeRing: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.assemble({
          base: "anchor",
          uses: {
            anchor: AutoMovieArchetypePart.use(spokeAnchor),
            spokes: AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(spoke), []),
          },
          joins: {},
          groups: [{
            index: "spoke",
            count: {
              name: "spokes", value: spokeCount, least: 4, most: 8, multipleOf: 2,
              reason: "The wheel has four, six or eight spokes in opposite pairs.",
            },
            each: {
              copies: { spokes: [{ key }] },
              childPorts: {
                anchor: {
                  [key]: partPort([0, 0, 0], "support", turnedFrame("y", scaled<string>({ dimension: "{spoke}" }, pitch))),
                },
              },
              joins: { [key]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("anchor", key), AutoMovieArchetypePart.ref("spokes", "inner", key)) },
            },
          }],
          ports: {
            center: AutoMovieArchetypePart.ref("anchor", "center"),
          },
        }),
      ),
    },
    joins: {
      rimJoin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hubBoss", "center"), AutoMovieArchetypePart.ref("rim", "center")),
      spokesJoin: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("hubBoss", "center"),
        AutoMovieArchetypePart.ref("spokeRing", "center"),
      ),
    },
    ports: {
      seat: AutoMovieArchetypePart.ref("hubBoss", "seat"),
      tread: AutoMovieArchetypePart.ref("hubBoss", "tread"),
      mark: AutoMovieArchetypePart.ref("rim", "mark"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("rim", "grip"),
    },
  });
}
