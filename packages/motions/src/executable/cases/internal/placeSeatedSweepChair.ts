import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { need } from "../feature/need";
import { requireValue } from "../requireValue";
import type { IPlacedSeat } from "./IPlacedSeat";

export namespace placeSeatedSweepChair {
  export type IInput = Omit<
    Extract<AutoMovieArchetypeSeat.IParams, { kind: "dining" }>,
    "location" | "id" | "kind" | "seatDepth"
  > & { seed?: number };
}

/** Put the chair's named face at the existing sweep's front edge and height. */
export function placeSeatedSweepChair(
  compiler: AutoMovieCompiler,
  seat: IPlacedSeat,
  input?: placeSeatedSweepChair.IInput,
): IAutoMovieMotionPerformance.IProp {
  const { seed, ...rest } = need(input, "Seated sweep chair needs dining seat dimensions and mass.");
  const location = {
    file: "packages/motions/src/executable/cases/internal/placeSeatedSweepChair.ts",
    line: 29,
    column: 3,
  };
  const model = AutoMovieArchetypeSeat.create(
    {
      ...rest,
      id: "chair",
      kind: "dining",
      location,
      ...(seat.depth === undefined ? {} : { seatDepth: seat.depth }),
    },
    seed,
  );
  const reader = requireValue(compiler.model.prepare(model, { tables: ["site"], sites: ["seat"] }));
  const edge = requireValue(reader.read({
    type: "site",
    id: "seat",
    state: {},
    placement: AutoMovieGeometryTransform.identity(),
  })).frame.translation;
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    seat.yaw,
  );
  return AutoMovieMotionHumanObject.prop({
    id: "chair",
    location,
    subject: model,
    frame: {
      position: AutoMovieGeometryVector3.subtract(
        seat.at,
        AutoMovieGeometryQuaternion.rotateVector(turn, edge),
      ),
      rotation: turn,
    },
    fixed: true,
  });
}
