import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeWheelAssembly } from "../../../templates/vehicles/AutoMovieArchetypeWheelAssembly";
import { AutoMovieArchetypeRunner } from "../../../templates/mechanisms/AutoMovieArchetypeRunner";
import { scaled } from "../transport/authored-measures/scaled";
import { sum } from "../transport/authored-measures/sum";
import { sidesAlike } from "../transport/contact-surfaces/sidesAlike";
import { zeroOffset } from "../transport/vehicle-structures/zeroOffset";
import { PART_FRAMES } from "../transport/part-templates/PART_FRAMES";
import { partPort } from "../transport/part-templates/partPort";

/** The opposed wheel mounts on a steerable or fixed beam. */
export function runnerAxle(params: AutoMovieArchetypeWheelModule.IPairedAxleParams = {}): IAutoMoviePartAssembly {
  const track = params.track ?? 1.0;
  const carrierWidth = params.carrierWidth ?? 2.0;
  const carrierHeight = params.carrierHeight ?? 0.02;
  const carrierDepth = params.carrierDepth ?? 0.6;
  const rolling: boolean = params.rolling ?? true;
  const halfTrack = scaled(0.5, track);
  const negHalfTrack = scaled(-0.5, track);
  const halfHeight = scaled(0.5, carrierHeight);
  const negHalfHeight = scaled(-0.5, carrierHeight);

  const carrier: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: carrierWidth,
        height: carrierHeight,
        depth: carrierDepth,
      },
      material: "steel",
      weight: { type: "density", kgPerM3: 7850 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      top: partPort([0, halfHeight, 0], "both"),
      left: partPort([halfTrack, 0, 0], "support"),
      right: partPort([negHalfTrack, 0, 0], "support"),
    },
    drawing: { type: "finish", bodies: [{ form: { type: "block", unit: "shortest", edge: 0.16, cut: true } }] },
  });

  // The kingpin stands upright and carries a level axle that points out of the vehicle.
  const leftKnuckle = AutoMovieArchetypePart.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
  });
  const rightKnuckle = AutoMovieArchetypePart.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_X_ROLL),
  });

  const pivot = (side: string, part: ReturnType<typeof AutoMovieArchetypePart.frame>) => ({
    part, at: AutoMovieArchetypePart.ref("carrier", side), demand: { mount: "kingpin" },
    ...(params.steerRange === undefined ? { joinName: side + "Hold" } : {
      joinName: side + "Steer", joint: { type: "hinge" as const, range: params.steerRange },
    }),
  });
  const wheel = (side: "left" | "right") => ({
    part: params[side] ?? AutoMovieArchetypeWheelAssembly.compose(),
    at: AutoMovieArchetypePart.ref(side + "Knuckle", "axle"),
    joinName: side + "Mount",
    demand: { mount: "base", ports: { mark: {} }, controls: { spin: { unit: "degrees" as const } } },
    publish: {
      ports: { [side + "Mark"]: "mark" },
      controls: { [side + "Spin"]: "spin" },
      ...(rolling ? { bands: { [side + "Road"]: "road" } } : {}),
    },
  });
  const axle = AutoMovieArchetypeRunner.part({
    base: "carrier",
    body: carrier,
    gear: {
      leftKnuckle: pivot("left", leftKnuckle),
      rightKnuckle: pivot("right", rightKnuckle),
      left: wheel("left"),
      right: wheel("right"),
    },
    ports: { base: AutoMovieArchetypePart.ref("carrier", "base"), top: AutoMovieArchetypePart.ref("carrier", "top") },
  });
  const pairs: [string, string][] = [["leftSpin", "rightSpin"]];
  if (params.steerRange !== undefined) pairs.push(["leftSteer", "rightSteer"]);
  return {
    ...axle,
    rig: {
      ...axle.rig,
      symmetries: [{
        ...sidesAlike(pairs, "x", pairs.flat().map((of) => ({ of })))[0]!,
        sameParts: ["left", "right"],
        ...(params.steerRange !== undefined && {
          enabled: zeroOffset<string>(sum<string>(params.steerRange[0], params.steerRange[1])),
        }),
      }],
    },
  };
}
