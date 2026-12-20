import type {
  IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentFixture, IAutoMovieEnvironmentRide, IAutoMovieModel,
  IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { acousticClass } from "../family/acousticClass";
import { placedExtent } from "../family/placedExtent";
import { convexForm } from "../model-form/convexForm";
import { restExtent } from "../model-runtime/restExtent";
import { prepareCompose, preparePoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { prepareSpatialPath } from "../spatial-path/prepareSpatialPath";
import { SURFACE_EDGE_TOLERANCE } from "../world-surface-height/SURFACE_EDGE_TOLERANCE";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentMaterial } from "./environmentMaterial";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";
import { planOverlap } from "./planOverlap";

export function environmentRide(
  builder: IEnvironmentBuilder, entry: string, body: IAutoMovieEnvironmentRide, frame: IAutoMovieRigidTransform,
): () => void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type V = IAutoMovieVector3;
  const { state, qualify, publish } = builder;
  const { rail, path } = body;
  const owner = qualify([entry]);
  const field = ["entries", entry, "content"];
  const curve = prepareSpatialPath(path);
  if (!curve) throw new EnvironmentFault([...field, "path"], "Invalid arc or initial normal");
  const { length, at } = curve;
  const world = prepareCompose(frame);
  const eps = SURFACE_EDGE_TOLERANCE;
  if (!(rail.gauge > rail.width && rail.width > 0 && rail.height > 0 && Number.isSafeInteger(rail.segments) &&
    rail.segments > 0 && rail.segments <= 0xffffffff)) throw new EnvironmentFault([...field, "rail"], "Invalid rail section");
  if (!body.cars.length) throw new EnvironmentFault([...field, "cars"], "Declare at least one car");
  const stops: IAutoMovieEnvironmentFixture.IStop[] = [];
  const emit: (() => void)[] = [];
  const cars = body.cars.map((car) => {
    range(car.rest, ["cars", car.id, "rest"]);
    const model = builder.lookup(entry, car.model);
    const site = model.scene.affordances?.find((s) => s.id === car.boarding && s.kind === "surface");
    if (car.boarding && (!site?.depth || !site.width || !site.frame.translation.x || site.frame.rotation.x || site.frame.rotation.z))
      throw new EnvironmentFault([...field, "cars", car.id, "boarding"], "Select a level side boarding surface");
    const pose = world(at(car.rest));
    const key: Path = [entry, car.id];
    publish(key, pose);
    builder.sites(key, pose, model);
    const extent = restExtent(model.scene.parts);
    const bounds = placedExtent(extent, of(pose.position, pose.rotation));
    emit.push(() => builder.place(key, pose, model, undefined, [], true));
    return { car, site, pose, model, extent, bounds };
  });
  for (const [i, a] of cars.entries()) for (const b of cars.slice(0, i))
    if ((["x", "y", "z"] as const).every((k) => a.bounds.min[k] < b.bounds.max[k] && b.bounds.min[k] < a.bounds.max[k]))
      throw new EnvironmentFault([...field, "cars", a.car.id, "rest"], "Car rest bounds overlap " + b.car.id);
  const platforms = new Map<string, string>();
  const occupied: V[][] = [];
  for (const station of body.stations ?? []) {
    const { id, thickness, finish, width, gap = 0 } = station;
    const key: Path = [entry, "stops", id];
    const loc = [...field, "stations", id];
    range(station.at, ["stations", id, "at"]);
    const row = cars.find((c) => c.car.id === station.car);
    const site = row?.site;
    if (!row || !site) throw new EnvironmentFault([...loc, "car"], "A station needs a car with a boarding site");
    const held = world(at(station.at));
    const sill = prepareCompose(held)({ position: site.frame.translation, rotation: site.frame.rotation });
    if (Math.abs(held.rotation.x) > eps || Math.abs(held.rotation.z) > eps ||
      !(width > 0 && thickness > 0 && station.length > 0 && gap >= 0))
      throw new EnvironmentFault(loc, "Use a level track and positive platform dimensions");
    publish(key, sill);
    const sign = Math.sign(site.frame.translation.x);
    const depth = Math.max(station.length, site.depth!);
    const edge = Math.abs(site.frame.translation.x) + site.width! / 2 + gap;
    const outline = { type: "rectangle", x: sign > 0 ? edge : -edge - width,
      z: site.frame.translation.z - depth / 2, width, depth } as const;
    const ring = environmentOutline(outline, held, site.frame.translation.y).boundary;
    const signature = JSON.stringify([ring, thickness, finish]);
    const spaceId = platforms.get(signature) ?? qualify(key);
    const portalId = qualify(key) + "/boarding";
    builder.landings.set(qualify(key), spaceId);
    const here = row.car.rest === station.at || path.closed === true && Math.abs(row.car.rest - station.at) === length;
    stops.push({ id, frame: sill, portalId, doorId: null, occupied: here, open: here });
    const facing = prepareCompose(sill)(environmentFrame({ x: sign * (site.width! / 2 + gap), y: 0, z: 0 }, sign * 90));
    emit.push(() => state.portals.push({ id: portalId, kind: "station", frame: facing, spaceId, width: site.depth!, height: null }));
    if (platforms.has(signature)) continue;
    if (occupied.some((other) => planOverlap(ring, other) > eps)) throw new EnvironmentFault(loc, "Overlapping platforms");
    occupied.push(ring);
    platforms.set(signature, spaceId);
    // Along a straight, unbanked span the extrema of every box projection
    // are attained at the ends. Never certify a curved sweep by samples.
    if (path.points.length !== 2 || path.closed || path.tilt?.some((v) => v !== 0))
      throw new EnvironmentFault(loc, "Platform clearance requires a certified swept car envelope on this path");
    const relative = prepareRelative(held);
    for (const other of cars) {
      const pose = relative(other.pose);
      const bounds = placedExtent(other.extent, of(pose.position, pose.rotation));
      const overlap = (sign > 0 ? bounds.max.x : -bounds.min.x) - edge;
      if (overlap > eps && bounds.min.y < site.frame.translation.y && bounds.max.y > site.frame.translation.y - thickness)
        throw new EnvironmentFault(loc, "Platform intersects " + other.car.id + " by " + overlap + " m");
    }
    if (edge < (rail.gauge + rail.width) / 2 && thickness > site.frame.translation.y)
      throw new EnvironmentFault(loc, "Platform intersects a rail");
    emit.push(() => {
      const { scene, shapes } = environmentMass(spaceId, { type: "mass", outline, height: thickness, finish });
      const pose = prepareCompose(held)(environmentFrame({ x: 0, y: site.frame.translation.y - thickness, z: 0 }));
      builder.built(key, pose, scene, shapes, finish.material);
      builder.space(spaceId, key, [environmentPatch(spaceId, spaceId, { id: "platform", kind: "floor",
        anchor: ring[0]!, polygon: ring, material: finish.material }, environmentFrame(), true)]);
    });
  }
  state.tracks.set(JSON.stringify([entry]), { id: owner, frame, path, length,
    rest: Object.fromEntries(body.cars.map((c) => [c.id, c.rest])),
    stops: Object.fromEntries((body.stations ?? []).map((s) => [s.id, s.at])) });
  for (const row of cars) {
    const key: Path = [entry, row.car.id];
    const fixture: IAutoMovieEnvironmentFixture = { id: qualify(key), kind: "ride", frame: row.pose,
      entryId: qualify(key), jointIds: row.model.joints.map((j) => j.id),
      stops: stops.filter((s) => body.stations?.some((p) => p.id === s.id && p.car === row.car.id)) };
    state.fixtures.set(JSON.stringify(key), fixture);
    if (cars.length === 1) state.fixtures.set(JSON.stringify([entry]), fixture);
  }
  return () => {
    const key: Path = [entry, "track"];
    const id = qualify(key);
    const scene: IAutoMovieModel = { id, name: id, origin: "generated", asset: null, body: null, skeleton: null,
      parts: [], materials: [environmentMaterial(id, rail.finish)], acoustic: acousticClass(rail.finish.material) };
    const shapes: IAutoMoviePhysicalShape[] = [];
    const count = (path.points.length - (path.closed ? 0 : 1)) * rail.segments;
    let start = preparePoint(at(0));
    for (let i = 1; i <= count; ++i) {
      const end = preparePoint(at(length * i / count));
      for (const side of [-1, 1]) {
        const points: V[] = [];
        for (const point of [start, end]) for (const edge of [-1, 1]) for (const y of [-rail.height, 0])
          points.push(point({ x: (side * rail.gauge + edge * rail.width) / 2, y, z: 0 }));
        const form = convexForm(points);
        const name = String(shapes.length);
        scene.parts.push({ id: name, name, material: id, attachedBone: null, geometry: form.geometry, transform: form.frame });
        shapes.push({ ...form.solid!, id: name });
      }
      start = end;
    }
    builder.built(key, frame, scene, shapes, rail.finish.material);
    for (const action of emit) action();
  };

  function range(value: number, path: string[]): void {
    if (!(value >= 0 && value <= length)) throw new EnvironmentFault([...field, ...path], "Outside the track",
      { kind: "range", minimum: 0, maximum: length, unit: "m" });
  }
}
