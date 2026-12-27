import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { readCarrier } from "./readCarrier";

/** Where the stops of a carrier stand in its own space. Its faults are told where it is laid. */
export function carrierAnchors(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentCarrier,
): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const { course, stops } = readCarrier(
    {
      ...builder,
      report: () => undefined,
      attempt: (_, operation) => {
        try {
          return operation();
        } catch {
          return undefined;
        }
      },
    },
    id,
    body,
  );
  return new Map(stops.flatMap(({ stop, carried }) => typeof stop.at === "number"
    ? [["stops/" + stop.id, prepareCompose(course.car(stop.at))(carried)] as const]
    : []));
}
