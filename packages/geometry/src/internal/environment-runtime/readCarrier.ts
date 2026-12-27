import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICarrier } from "./ICarrier";
import type { ICarrierCourse } from "./ICarrierCourse";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { carrierCourse } from "./carrierCourse";
import { carrierEdge } from "./carrierEdge";
import { environmentFrame } from "./environmentFrame";

/**
 * Read the way, the cars and the stops of a carrier before it is placed. A car or a
 * stop that cannot be read is left out by itself.
 *
 * @throws {EnvironmentFault} When the way leads nowhere.
 */
export function readCarrier(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentCarrier,
): ICarrier {
  const { attempt, report, lookup, modelSites } = builder;
  const field = ["entries", id, "content"];
  const course: ICarrierCourse | null = carrierCourse(body);
  if (!course)
    throw new EnvironmentFault([...field, "way"], "The way has no length, or its first normal lies along it");
  const names = new Set<string>(["stops", "walls"]);
  const cars: ICarrier.ICar[] = body.cars.flatMap(
    (car) => attempt([...field, "cars", car.id], () => [readCar(car)]) ?? [],
  );
  if (!body.cars.length)
    report(new EnvironmentFault([...field, "cars"], "Declare at least one car"));
  const stopped = new Set<string>();
  const stops: ICarrier.IStop[] = (body.stops ?? []).flatMap(
    (stop) => attempt([...field, "stops", stop.id], () => [readStop(stop)]) ?? [],
  );
  return { course, cars, stops, names };

  function readCar(car: IAutoMovieEnvironmentCarrierCar): ICarrier.ICar {
    if (!car.id.trim() || names.has(car.id))
      throw new RangeError("Repeated, blank or reserved id of a car");
    names.add(car.id);
    const model: IEnvironmentInput.IModel = lookup(id, car.model);
    const runs: IAutoMovieRigidTransform | undefined = car.runs === undefined
      ? undefined
      : modelSites(model).get(car.runs);
    if (car.runs !== undefined && !runs)
      report(new EnvironmentFault([...field, "cars", car.id, "runs"], "Missing site, so the origin of the model runs on the way"));
    const opened: IEnvironmentInput.IModel = model.poses?.get("cars/" + car.id) ??
      model;
    const closed: IAutoMovieModelProducts.IExtent = restExtent(
      model.scene.parts,
    );
    const wide: IAutoMovieModelProducts.IExtent = restExtent(
      opened.scene.parts,
    );
    return {
      car,
      model,
      opened,
      offset: runs ? inverse(runs) : environmentFrame(),
      closed,
      box: {
        min: {
          x: Math.min(closed.min.x, wide.min.x),
          y: Math.min(closed.min.y, wide.min.y),
          z: Math.min(closed.min.z, wide.min.z),
        },
        max: {
          x: Math.max(closed.max.x, wide.max.x),
          y: Math.max(closed.max.y, wide.max.y),
          z: Math.max(closed.max.z, wide.max.z),
        },
      },
    };
  }

  function readStop(stop: IAutoMovieEnvironmentCarrierStop): ICarrier.IStop {
    if (!stop.id.trim() || stopped.has(stop.id))
      throw new RangeError("Repeated or blank id of a stop");
    stopped.add(stop.id);
    const served: ICarrier.ICar[] = cars.filter(
      ({ car }) => stop.car === undefined || car.id === stop.car,
    );
    const first: ICarrier.ICar | undefined = served[0];
    const at = [...field, "stops", stop.id];
    if (!first)
      throw new EnvironmentFault([...at, "car"], "No car stops here", undefined, undefined, undefined, undefined,
        stop.car === undefined || names.has(stop.car));
    const edge: ICarrierEdge | null = carrierEdge(
      first.model,
      stop.site,
      first.closed,
    );
    if (!edge)
      throw new EnvironmentFault([...at, "site"], "Name an opening or a face of the car",
        { kind: "alternatives", values: (first.model.scene.affordances ?? [])
          .map((site) => site.id).filter((id) => carrierEdge(first.model, id, first.closed)) });
    return {
      stop,
      served,
      edge,
      carried: prepareCompose(first.offset)(edge.frame),
    };
  }
}
