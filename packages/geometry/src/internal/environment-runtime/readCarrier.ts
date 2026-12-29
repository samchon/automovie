import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse, prepareCompose, prepareRelative } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICarrier } from "./ICarrier";
import type { ICarrierCourse } from "./ICarrierCourse";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { aroundBoxes } from "./aroundBoxes";
import { carrierCourse } from "./carrierCourse";
import { carrierEdge } from "./carrierEdge";
import { carrierRestControls } from "./carrierRestControls";
import { environmentFrame } from "./environmentFrame";
import { resolveModelControls } from "./resolveModelControls";

/**
 * Read the way, the cars and the stops of a carrier before it is placed. A car or a
 * stop that cannot be read is left out by itself.
 *
 * @throws {EnvironmentFault} When the way leads nowhere.
 */
export function readCarrier(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentCarrier,
): ICarrier {
  const { attempt, report, lookup, modelSites, extent } = builder;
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
  const byId = new Map(cars.map((row) => [row.car.id, row]));
  const stopped = new Set<string>();
  const stops: ICarrier.IStop[] = (body.stops ?? []).flatMap(
    (stop) => attempt([...field, "stops", stop.id], () => readStop(stop)) ?? [],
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
    const closed: IAutoMovieModelProducts.IExtent = extent(model);
    return {
      car: car.entrances || car.joints?.length
        ? { ...car, joints: carrierRestControls(car, body.stops ?? []) ?? [] }
        : car,
      model,
      opened,
      offset: runs ? inverse(runs) : environmentFrame(),
      closed,
      box: opened === model ? closed : aroundBoxes([closed, extent(opened)]),
    };
  }

  function readStop(stop: IAutoMovieEnvironmentCarrierStop): ICarrier.IStop[] {
    if (!stop.id.trim() || stopped.has(stop.id))
      throw new RangeError("Repeated or blank id of a stop");
    stopped.add(stop.id);
    const at = [...field, "stops", stop.id];
    const named = stop.car === undefined ? undefined : byId.get(stop.car);
    const rows = stop.car === undefined ? cars : named ? [named] : [];
    if (!rows.length)
      throw new EnvironmentFault([...at, "car"], "No car stops here", undefined, undefined, undefined, undefined,
        stop.car === undefined || names.has(stop.car));
    const candidates = rows.flatMap((row) => {
      const edge = attempt(at, () => readEdge(row));
      if (!edge) return [];
      const inward = inverse(edge.frame);
      const car = placedExtent(row.box, of(inward.position, inward.rotation));
      const eps: number = placeWeldDistance([edge.frame.position, car.min, car.max]);
      const projects: boolean = car.max.z > Math.max(0, stop.gap ?? 0) + eps;
      if (projects)
        report(new EnvironmentFault([...at, "gap"],
          'Car "' + row.car.id + '" projects ' + car.max.z + " m beyond its edge"));
      return [{ row, edge, projects, carried: prepareCompose(row.offset)(edge.frame) }];
    });
    // A shared platform fits the widest compatible threshold. Break ties by identity
    // so changing the car declaration order cannot move the landing.
    let reference = candidates[0];
    if (!reference) return [];
    for (const candidate of candidates)
      if (candidate.projects !== reference.projects ? !candidate.projects :
        candidate.edge.width > reference.edge.width ||
        candidate.edge.width === reference.edge.width && candidate.row.car.id < reference.row.car.id)
        reference = candidate;
    const { edge, carried } = reference;
    const relative = prepareRelative(carried);
    const served = new Map<ICarrier.ICar, ICarrierEdge>();
    for (const candidate of candidates) {
      if (candidate.projects && !reference.projects) continue;
      const { position, rotation } = relative(candidate.carried);
      const eps: number = placeWeldDistance([carried.position, candidate.carried.position]);
      if (candidate !== reference && (Math.max(Math.abs(position.x), Math.abs(position.y), Math.abs(position.z)) > eps ||
        Math.max(Math.abs(rotation.x), Math.abs(rotation.y), Math.abs(rotation.z)) > weldDistance(1))) {
        report(new EnvironmentFault([...at, stop.type === "entrance" ? "entrance" : "site"],
          'The threshold of car "' + candidate.row.car.id + '" does not meet the landing of car "' +
          reference.row.car.id + '" at the same position and heading.'));
        continue;
      }
      served.set(candidate.row, candidate.edge);
    }
    return [{ stop, served, edge, carried }];

    function readEdge({ car, model, closed }: ICarrier.ICar): ICarrierEdge {
      let site: string;
      let where: readonly string[];
      if (stop.type === "entrance") {
        const { entrance } = stop;
        const { entrances = {} } = car;
        if (!Object.hasOwn(entrances, entrance))
          throw new EnvironmentFault(
            [...at, "entrance"], `Car "${car.id}" has no entrance "${entrance}".`,
            { kind: "alternatives", values: Object.keys(entrances) },
          );
        const selected = entrances[entrance]!;
        const source = [...field, "cars", car.id, "entrances", entrance];
        where = [...source, "site"];
        site = selected.site;
        if (selected.joints?.length) {
          const controls = resolveModelControls(model, selected.joints);
          for (const { index, name } of controls.missing)
            report(new EnvironmentFault([...source, "joints", index], `No control "${name}" on car "${car.id}".`));
          for (const { index, target } of controls.duplicates)
            report(new EnvironmentFault([...source, "joints", index], `Repeated entrance joint "${target}".`));
        }
      } else {
        site = stop.site;
        where = [...at, "site"];
      }
      const edge = carrierEdge(model, site, closed);
      if (!edge)
        throw new EnvironmentFault(where, `Name an opening or a face of car "${car.id}" in place of "${site}".`,
          { kind: "alternatives", values: (model.scene.affordances ?? [])
            .map((one) => one.id).filter((id) => carrierEdge(model, id, closed)) });
      return edge;
    }
  }
}
