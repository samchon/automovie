import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentFixture,
  IAutoMovieEnvironmentRide,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { convexForm } from "../model-form/convexForm";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { materialSound } from "../physical-material/materialSound";
import {
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentMaterial } from "./environmentMaterial";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";
import { planOverlap } from "./planOverlap";
import { platformClearance } from "./platformClearance";

/** Lay a track with its cars and platforms. Cars and platforms that meet stand as stated. */
export function environmentRide(
  builder: IEnvironmentBuilder, entry: string, body: IAutoMovieEnvironmentRide, frame: IAutoMovieRigidTransform,
): () => void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type V = IAutoMovieVector3;
  const { state, qualify, publish, report } = builder;
  const { rail, path } = body;
  const owner = qualify([entry]);
  const field = ["entries", entry, "content"];
  const curve = spatialPathTable(path);
  if (!curve)
    throw new EnvironmentFault([...field, "path"], "Invalid arc or initial normal");
  const { length } = curve;
  const at = (distance: number) => spatialFrame(curve, distance);
  const world = prepareCompose(frame);
  // Without a section the cars and platforms stand and no rail is drawn.
  const drawn: boolean = rail.width > 0 && rail.height > 0 && Number.isSafeInteger(rail.segments) &&
    rail.segments > 0 && rail.segments <= 0xffffffff;
  if (!drawn || rail.gauge <= rail.width)
    report(new EnvironmentFault([...field, "rail"], "Invalid rail section"));
  if (!body.cars.length)
    report(new EnvironmentFault([...field, "cars"], "Declare at least one car"));
  const stops: IAutoMovieEnvironmentFixture.IStop[] = [];
  const emit: (() => void)[] = [];
  const names = new Set<string>();
  const cars = body.cars.flatMap(
    (car) => builder.attempt([...field, "cars", car.id], () => [prepareCar(car)]) ?? [],
  );

  function prepareCar(car: IAutoMovieEnvironmentRide["cars"][number]) {
    if (names.has(car.id)) throw new RangeError("Duplicate car");
    names.add(car.id);
    const rest: number = range(car.rest, ["cars", car.id, "rest"]);
    const model = builder.lookup(entry, car.model);
    const named = model.scene.affordances?.find(
      (s) => s.id === car.boarding && s.kind === "surface",
    );
    const site = named?.depth && named.width && named.frame.translation.x && !named.frame.rotation.x && !named.frame.rotation.z
      ? named
      : undefined;
    if (car.boarding && !site)
      report(new EnvironmentFault([...field, "cars", car.id, "boarding"], "Select a level side boarding surface"));
    const pose = world(at(rest));
    const key: Path = [entry, car.id];
    publish(key, pose);
    builder.sites(key, pose, model);
    const extent = restExtent(model.scene.parts);
    const bounds = placedExtent(extent, of(pose.position, pose.rotation));
    emit.push(() => builder.place(key, pose, model, undefined, [], true));
    return { car, rest, site, pose, model, extent, bounds };
  }
  for (const [i, a] of cars.entries()) for (const b of cars.slice(0, i))
    if (
      (["x", "y", "z"] as const).every((k) => a.bounds.min[k] < b.bounds.max[k] && b.bounds.min[k] < a.bounds.max[k])
    )
      report(new EnvironmentFault([...field, "cars", a.car.id, "rest"], "Car rest bounds overlap " + b.car.id));
  const platforms: IPathTree<string | number | undefined, string> = {
    next: new Map(),
  };
  const occupied: V[][] = [];
  const clearance = body.stations?.length && cars.length
    ? platformClearance(
        curve,
        cars.map((c) => c.extent),
      )
    : undefined;
  const railChecks: { clear: (points: V[]) => boolean; loc: string[] }[] = [];
  /** How far along the track each station that stands is. */
  const stations = new Map<string, number>();
  for (const station of body.stations ??
    []) builder.attempt([...field, "stations", station.id], () => {
    const { id, thickness, finish, width } = station;
    const gap: number = Math.max(0, station.gap ?? 0);
    const key: Path = [entry, "stops", id];
    const loc = [...field, "stations", id];
    if (stations.has(id)) throw new RangeError("Duplicate station");
    const reached: number = range(station.at, ["stations", id, "at"]);
    const row = cars.find((c) => c.car.id === station.car);
    const site = row?.site;
    if (!row || !site)
      throw new EnvironmentFault([...loc, "car"], "A station needs a car with a boarding site");
    const stationFrame = at(reached);
    const held = world(stationFrame);
    const sill = prepareCompose(held)({ position: site.frame.translation, rotation: site.frame.rotation });
    const usable = new EnvironmentFault(loc, "Use a level track and positive platform dimensions");
    if (Math.max(Math.abs(held.rotation.x), Math.abs(held.rotation.z)) > weldDistance(1) ||
      width <= 0 || thickness <= 0 || station.length <= 0) throw usable;
    if (station.gap !== undefined && station.gap < 0) report(usable);
    stations.set(id, reached);
    publish(key, sill);
    const sign = Math.sign(site.frame.translation.x);
    const depth = Math.max(station.length, site.depth!);
    const edge = Math.abs(site.frame.translation.x) + site.width! / 2 + gap;
    const outline = { type: "rectangle", x: sign > 0 ? edge : -edge - width,
      z: site.frame.translation.z - depth / 2, width, depth } as const;
    const ring = environmentOutline(outline, held, site.frame.translation.y).boundary;
    // Stations that name the same slab in the same finish share one platform.
    const platform = pathNode(platforms, [thickness, finish.color, finish.metallic, finish.roughness, finish.material,
      ...ring.flatMap(({ x, y, z }) => [x, y, z])]);
    const spaceId = platform.value ?? qualify(key);
    const portalId = qualify(key) + "/boarding";
    builder.landings.set(qualify(key), spaceId);
    const here = row.rest === reached || path.closed === true && Math.abs(row.rest - reached) === length;
    stops.push({ id, frame: sill, portalId, doorId: null, occupied: here, open: here });
    const facing = prepareCompose(sill)(environmentFrame({ x: sign * (site.width! / 2 + gap), y: 0, z: 0 }, sign * 90));
    emit.push(() => state.portals.push({ id: portalId, kind: "station", frame: facing, spaceId, width: site.depth!, height: null }));
    if (platform.value !== undefined) return;
    if (
      occupied.some((other) => planOverlap(ring, other) > placeWeldDistance([...ring, ...other]))
    )
      report(new EnvironmentFault(loc, "Overlapping platforms"));
    occupied.push(ring);
    platform.value = spaceId;
    const clear = clearance!(stationFrame, {
      min: { x: outline.x, y: site.frame.translation.y - thickness, z: outline.z },
      max: { x: outline.x + width, y: site.frame.translation.y, z: outline.z + depth },
    });
    if (clear) railChecks.push({ clear, loc });
    else report(new EnvironmentFault(loc, "Cannot separate the platform from the swept car envelope"));
    emit.push(() => {
      const { scene, shapes } = environmentMass(spaceId, { type: "mass", outline, height: thickness, finish });
      const pose = prepareCompose(held)(environmentFrame({ x: 0, y: site.frame.translation.y - thickness, z: 0 }));
      builder.built(key, pose, scene, shapes, finish.material);
      builder.space(spaceId, key, [environmentPatch(spaceId, spaceId, { id: "platform", kind: "floor",
        height: { kind: "constant", value: ring[0]!.y }, polygon: ring, material: finish.material }, environmentFrame(), true)]);
    });
  });
  pathNode(state.tracks, [entry]).value = { id: owner, frame, path, length,
    rest: Object.fromEntries(cars.map((c) => [c.car.id, c.rest])), stops: Object.fromEntries(stations) };
  for (const row of cars) {
    const key: Path = [entry, row.car.id];
    const fixture: IAutoMovieEnvironmentFixture = {
      id: qualify(key),
      kind: "ride",
      frame: row.pose,
      entryId: qualify(key),
      jointIds: row.model.joints.map((j) => j.id),
      stops: stops.filter((s) =>
        body.stations?.some((p) => p.id === s.id && p.car === row.car.id),
      ),
    };
    pathNode(state.fixtures, key).value = fixture;
    if (cars.length === 1) pathNode(state.fixtures, [entry]).value = fixture;
  }
  return () => {
    if (drawn) builder.attempt([...field, "rail"], layRails);
    for (const action of emit) builder.attempt(field, action);
  };

  function layRails(): void {
    const key: Path = [entry, "track"];
    const id = qualify(key);
    const scene: IAutoMovieModel = {
      id,
      name: id,
      origin: "generated",
      asset: null,
      body: null,
      skeleton: null,
      parts: [],
      materials: [environmentMaterial(id, rail.finish)],
      acoustic: materialSound(rail.finish.material),
    };
    const shapes: IAutoMoviePhysicalShape[] = [];
    const count = (path.points.length - (path.closed ? 0 : 1)) * rail.segments;
    let start = preparePoint(at(0));
    for (let i = 1; i <= count; ++i) {
      const end = preparePoint(at(length * i / count));
      for (const side of [-1, 1]) {
        const points: V[] = [];
        for (const point of [start, end]) for (const edge of [-1, 1]) for (
          const y of
          [-rail.height, 0]
        )
          points.push(point({ x: (side * rail.gauge + edge * rail.width) / 2, y, z: 0 }));
        for (const [i, check] of [...railChecks.entries()].reverse()) if (
          !check.clear(points)
        ) {
          report(
            new EnvironmentFault(
              check.loc,
              "Cannot separate the platform from a rail",
            ),
          );
          railChecks.splice(i, 1);
        }
        const form = convexForm(points);
        const name = String(shapes.length);
        scene.parts.push({
          id: name,
          name,
          material: id,
          attachedBone: null,
          geometry: form.geometry,
          transform: form.frame,
        });
        shapes.push({ ...form.solid!, id: name });
      }
      start = end;
    }
    builder.built(key, frame, scene, shapes, rail.finish.material);
  }

  /** The nearest place on the track. */
  function range(value: number, path: string[]): number {
    if (value < 0 || value > length) report(new EnvironmentFault([...field, ...path], "Outside the track",
      { kind: "range", minimum: 0, maximum: length, unit: "m" }));
    return Math.min(length, Math.max(0, value));
  }
}
