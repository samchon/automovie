import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a deck-mounted mixer with an empty `turret` pivot carrying `lift`
 * while keeping the `spout` and its `mouth` fixed on the body.
 */
export function declareMixerPart(
  params: AutoMovieArchetypeMixer.IParams = {},
): IAutoMoviePartAssembly {
  const bodyHeight = params.bodyHeight ?? 0.16;
  const bodyRadius = scaled(0.5, params.bodyDiameter ?? 0.048);
  const outletHeight = params.outletHeight ?? 0.11;
  const spoutReach = params.spoutReach ?? 0.14;
  const spoutRadius = scaled(0.5, params.spoutDiameter ?? 0.024);
  const leverWidth = params.leverWidth ?? 0.036;
  const leverHeight = params.leverHeight ?? 0.016;
  const leverDepth = params.leverDepth ?? 0.11;
  const leverTurn = params.leverTurn ?? 45;
  const leverLift = params.leverLift ?? 30;
  const material: string = params.material ?? "steel";

  const body: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: bodyRadius, inner: 0 },
          { y: bodyHeight, outer: bodyRadius, inner: 0 },
        ],
      },
      material,
      weight: { type: "density", kgPerM3: 8400 },
    },
    ports: {
      mount: partPort([0, 0, 0], "base"),
      spoutSeat: partPort(
        [0, sum(outletHeight, spoutRadius), 0],
        "support",
        PART_FRAMES.Y_TO_POS_Z,
      ),
      turretSeat: partPort([0, bodyHeight, 0], "support"),
    },
    ...(params.bodyDrawing !== undefined ? { drawing: params.bodyDrawing } : {}),
  });

  const spout: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: spoutRadius, inner: 0 },
          { y: spoutReach, outer: spoutRadius, inner: 0 },
        ],
      },
      material,
      weight: { type: "density", kgPerM3: 8400 },
    },
    ports: {
      root: partPort([0, 0, 0], "base"),
      // Spout local +Y points along model +Z; local +Z points along model -Y (downward).
      mouth: partPort(
        [0, spoutReach, spoutRadius],
        "support",
        PART_FRAMES.Y_TO_POS_Z,
      ),
    },
    sites: {
      mouth: {
        frame: partFrame(
          [0, spoutReach, spoutRadius],
          PART_FRAMES.Y_TO_POS_Z,
        ),
        surface: { type: "round", radius: spoutRadius },
        material,
      },
    },
  });

  // Empty coordinate frame: carries no solid and no mass, turns with `tap` and anchors `lift`.
  const turret = A.frame({
    pivot: partPort([0, 0, 0], "base"),
    liftPivot: partPort(
      [0, 0, scaled(-1, bodyRadius)],
      "support",
      PART_FRAMES.Y_TO_NEG_X_ROLL,
    ),
  });

  const lever: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: leverWidth,
        height: leverHeight,
        depth: leverDepth,
      },
      material,
      weight: { type: "density", kgPerM3: 8400 },
    },
    ports: {
      // Lever lifts about -X at its back bottom edge, clearing the spout below.
      hinge: partPort(
        [0, scaled(-0.5, leverHeight), scaled(-0.5, leverDepth)],
        "base",
        PART_FRAMES.Y_TO_NEG_X_ROLL,
      ),
    },
    sites: {
      grip: {
        frame: partFrame([0, scaled(0.5, leverHeight), scaled(0.25, leverDepth)]),
        surface: {
          type: "rectangle",
          width: leverWidth,
          depth: scaled(0.5, leverDepth),
        },
        material,
      },
    },
  });

  const stream = params.stream;
  const waterStandIn: IAutoMoviePartLeaf | undefined =
    stream !== undefined
      ? A.leaf({
          element: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: 0.001, inner: 0 },
                { y: 0.001, outer: 0.001, inner: 0 },
              ],
            },
            material: stream.material ?? "water",
            weight: { type: "drawing" },
          },
          ports: {
            source: partPort([0, 0, 0], "base"),
          },
        })
      : undefined;

  return A.assemble({
    base: "body",
    uses: {
      body: A.use(body),
      spout: A.use(spout),
      turret: A.use(turret),
      lever: A.use(lever),
      ...(waterStandIn !== undefined ? { water: A.use(waterStandIn) } : {}),
    },
    joins: {
      spoutJoin: A.fixed(A.ref("body", "spoutSeat"), A.ref("spout", "root")),
      tap: A.hinge(
        A.ref("body", "turretSeat"),
        A.ref("turret", "pivot"),
        [scaled(-1, leverTurn), leverTurn],
      ),
      lift: A.hinge(
        A.ref("turret", "liftPivot"),
        A.ref("lever", "hinge"),
        [0, leverLift],
      ),
      ...(waterStandIn !== undefined
        ? {
            streamJoin: A.fixed(
              A.ref("spout", "mouth"),
              A.ref("water", "source"),
            ),
          }
        : {}),
    },
    ports: {
      mount: A.ref("body", "mount"),
      mouth: A.ref("spout", "mouth"),
    },
    sites: {
      mouth: A.ref("spout", "mouth"),
      grip: A.ref("lever", "grip"),
    },
    controls: {
      tap: { joint: "tap" },
      lift: { joint: "lift" },
      ...(stream !== undefined ? { pouring: { channel: "pouring" } } : {}),
    },
    ...(stream !== undefined
      ? {
          rig: {
            channels: [
              {
                id: "pouring",
                unit: "share",
                range: { least: 0, most: 1 },
                rest: 0,
              },
            ],
          },
          outputs: [
            {
              channel: "pouring",
              factor: stream.flow,
              to: {
                type: "stream",
                part: "water",
                speed: stream.speed,
                falls: stream.falls,
              },
            },
          ],
        }
      : {}),
  });
}
