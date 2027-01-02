import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeRunningWheel } from "../../../templates/vehicles/AutoMovieArchetypeRunningWheel";
import { difference } from "../transport/authored-measures/difference";
import { scaled } from "../transport/authored-measures/scaled";
import { sidesAlike } from "../transport/contact-surfaces/sidesAlike";
import { JOINERY_DRESSES } from "../transport/detail-forms/JOINERY_DRESSES";
import { PART_FRAMES } from "../transport/part-templates/PART_FRAMES";
import { asPartUse } from "../transport/part-templates/asPartUse";
import { partPort } from "../transport/part-templates/partPort";

/**
 * Declare an independent swivel-and-roll caster preserving both coordinates through optional braking.
 */
export function declareCasterPart(
  params: AutoMovieArchetypeWheelModule.ICasterParams = {},
): IAutoMoviePartAssembly {
  const wheelRadius = params.wheelRadius ?? 0.06;
  const wheelWidth = params.wheel === undefined ? params.wheelWidth ?? 0.03 : params.wheelWidth;
  const trail = params.trail ?? 0.03;
  const forkDrop = params.forkDrop ?? 0.08;
  const braked: boolean = params.braked ?? true;
  const material: string = params.material ?? "rubber";

  const wheelUse =
    params.wheel !== undefined
      ? asPartUse(params.wheel)
      : AutoMovieArchetypePart.use(
          AutoMovieArchetypeRunningWheel.tyre({
            radius: wheelRadius,
            width: wheelWidth,
            boreRadius: 0.008,
            material,
            weight: { type: "measured", kg: 0.35 },
          }),
        );

  const mountPlate: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.08, height: 0.01, depth: 0.08 },
      material: "steel",
      weight: { type: "density", kgPerM3: 7850 },
    },
    ports: {
      top: partPort([0, 0.005, 0], "base"),
      kingpin: partPort([0, -0.005, 0], "support"),
    },
    drawing: JOINERY_DRESSES.board,
  });

  const fork = AutoMovieArchetypePart.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort(
      [scaled(-0.5, wheelWidth), scaled(-1, forkDrop), scaled(-1, trail)],
      "support",
      PART_FRAMES.Y_TO_POS_X_ROLL,
    ),
  });

  const shoulder = scaled(0.1, wheelWidth);
  const controls: Readonly<Record<string, IAutoMoviePartAssembly.Control>> =
    braked
      ? {
          swivel: { joint: "swivel" },
          roll: { joint: "roll" },
          brake: { channel: "brake" },
        }
      : {
          swivel: { joint: "swivel" },
          roll: { joint: "roll" },
        };

  return AutoMovieArchetypePart.assemble({
    base: "plate",
    uses: {
      plate: AutoMovieArchetypePart.use(mountPlate),
      fork: AutoMovieArchetypePart.use(fork),
      wheel: wheelUse,
    },
    joins: {
      swivel: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("plate", "kingpin"),
        AutoMovieArchetypePart.ref("fork", "kingpin"),
        "endless",
      ),
      roll: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("fork", "axle"), AutoMovieArchetypePart.ref("wheel", "seat"), "endless"),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("plate", "top"),
      mark: AutoMovieArchetypePart.ref("wheel", "mark"),
    },
    controls,
    bands: {
      road: {
        at: AutoMovieArchetypePart.ref("wheel", "tread"),
        axis: { joint: "roll" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: params.wheelRadius ?? AutoMovieArchetypePart.ref("wheel", "mark"),
        interval: [shoulder, difference(wheelWidth, shoulder)],
        material,
      },
    },
    rig: {
      symmetries: sidesAlike([], "x", [{ of: "swivel" }]),
      ...(braked ? {
        channels: [
          {
            id: "brake",
            unit: "share",
            range: { least: 0, most: 1 },
            rest: 0,
          },
        ],
        couplings: [
          {
            type: "latch",
            id: "brakeSwivel",
            locked: { of: "swivel" },
            by: { of: "brake" },
            free: { least: 0, most: 0.5 },
          },
          {
            type: "latch",
            id: "brakeRoll",
            locked: { of: "roll" },
            by: { of: "brake" },
            free: { least: 0, most: 0.5 },
          },
        ],
      } : {}),
    },
  });
}
