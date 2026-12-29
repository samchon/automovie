import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelModule as Wheel } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeRunner as Runner } from "../../templates/AutoMovieArchetypeRunner";

/** The opposed wheel mounts on a steerable or fixed beam. */
export function runnerAxle(params: Wheel.IPairedAxleParams): IAutoMoviePartAssembly {
  const scaled = (left: number, right: IAutoMovieModelDeclaration.IExpression<string>) =>
    ({ operator: "*", left, right } as const);
  const partPort = (
    xyz: IAutoMoviePartPort["frame"]["xyz"],
    accepts: IAutoMoviePartPort["accepts"],
    xyzw: readonly [number, number, number, number] = [0, 0, 0, 1],
  ): IAutoMoviePartPort => ({ frame: { xyz, xyzw }, accepts });
  const track = params.track ?? 1.0;
  const carrierWidth = params.carrierWidth ?? 2.0;
  const carrierHeight = params.carrierHeight ?? 0.02;
  const carrierDepth = params.carrierDepth ?? 0.6;
  const rolling: boolean = params.rolling ?? true;
  const halfTrack = scaled(0.5, track);
  const negHalfTrack = scaled(-0.5, track);
  const halfHeight = scaled(0.5, carrierHeight);
  const negHalfHeight = scaled(-0.5, carrierHeight);

  const carrier: IAutoMoviePartLeaf = A.leaf({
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
  const leftKnuckle = A.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", [0, 0, -Math.SQRT1_2, Math.SQRT1_2]),
  });
  const rightKnuckle = A.frame({
    kingpin: partPort([0, 0, 0], "base"),
    axle: partPort([0, 0, 0], "support", [0, 0, Math.SQRT1_2, Math.SQRT1_2]),
  });

  const pivot = (side: string, part: ReturnType<typeof A.frame>) => ({
    part, at: A.ref("carrier", side), demand: { mount: "kingpin" },
    ...(params.steerRange === undefined ? { joinName: side + "Hold" } : {
      joinName: side + "Steer", joint: { type: "hinge" as const, range: params.steerRange },
    }),
  });
  const wheel = (side: "left" | "right") => ({
    part: params[side] ?? Wheel.compose(),
    at: A.ref(side + "Knuckle", "axle"),
    joinName: side + "Mount",
    demand: { mount: "base", ports: { mark: {} }, controls: { spin: { unit: "degrees" as const } } },
    publish: {
      ports: { [side + "Mark"]: "mark" },
      controls: { [side + "Spin"]: "spin" },
      ...(rolling ? { bands: { [side + "Road"]: "road" } } : {}),
    },
  });
  return Runner.part({
    base: "carrier",
    body: carrier,
    gear: {
      leftKnuckle: pivot("left", leftKnuckle),
      rightKnuckle: pivot("right", rightKnuckle),
      left: wheel("left"),
      right: wheel("right"),
    },
    ports: { base: A.ref("carrier", "base"), top: A.ref("carrier", "top") },
  });
}
