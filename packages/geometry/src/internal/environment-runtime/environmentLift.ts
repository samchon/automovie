import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentFixture,
  IAutoMovieEnvironmentLift,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { restExtent } from "../model-runtime/restExtent";
import { pathNode } from "../path-tree/pathNode";
import {
  inverse,
  prepareCompose,
  prepareRelative,
} from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { environmentDimension } from "./environmentDimension";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";
import { openingFill } from "./openingFill";
import { routeLink } from "./routeLink";
import { uprightFrame } from "./uprightFrame";

// Pascal Editor d1a23f1d packages/nodes/src/elevator/renderer.tsx:1513,1764-1785
// and renderer.test.tsx:164-191. Both door pockets clear the stationary panel.
// A shaft, a stop or a landing that does not fit stands as stated.
export function environmentLift(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentLift, placed: IAutoMovieRigidTransform,
): () => void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type Portal = IAutoMovieEnvironmentRouteGraph.IPortal;
  const { state, qualify, publish, lookup } = builder;
  const { shaft, landing, call } = body;
  const frame: IAutoMovieRigidTransform = uprightFrame(placed);
  const wall: number = Math.max(0, body.wall);
  const gap: number = Math.max(0, body.gap);
  const field = ["entries", id, "content"];
  const owner: string = qualify([id]);
  const world = prepareCompose(frame);
  const relative = prepareRelative(frame);
  if (wall <= 0) fail(["wall"], "Use positive shaft wall thickness");
  if (gap <= 0) fail(["gap"], "Use a positive sill gap");
  if (body.stops.length < 2 || !body.stops.some((s) => s.id === body.rest.stop))
    fail(["rest", "stop"], "Name one of at least two stops");
  const names = new Set<string>();
  const declared = body.stops.filter((stop) => {
    const known: boolean = !stop.id.trim() || names.has(stop.id);
    if (known) fail(["stops", stop.id], "Duplicate or blank stop id");
    names.add(stop.id);
    return !known;
  });
  const car = lookup(id, body.car.model);
  const entrance = car.scene.affordances?.find(
    (a) => a.id === body.car.entrance && a.kind === "aperture",
  );
  const driven = new EnvironmentFault(
    field,
    "Measure both apertures and set door travel through the lift rest state",
  );
  if (body.doors.values) builder.report(driven);
  const { values: _, ...panels } = body.doors;
  const fill = openingFill(builder, id, "doors", panels, [...field, "doors"]);
  if (!entrance?.width || !entrance.height || !fill.clear || !fill.model)
    throw driven;
  const doors = fill.model;
  const width = Math.min(entrance.width, fill.clear.x);
  const height = Math.min(entrance.height, fill.clear.y);
  const offset = inverse({
    position: entrance.frame.translation,
    rotation: entrance.frame.rotation,
  });
  if (
    placed.rotation.x ||
    placed.rotation.z ||
    offset.rotation.x ||
    offset.rotation.y ||
    offset.rotation.z
  )
    fail([], "Align the shaft and car aperture with the upright sill frame");
  const cab = restExtent((car.poses?.get("cab") ?? car).scene.parts);
  const closed = restExtent(car.scene.parts);
  const panel = restExtent(doors.scene.parts);
  const opened = restExtent((doors.poses?.get("doors") ?? doors).scene.parts);
  const eps = placeWeldDistance([
    frame.position,
    offset.position,
    ...[cab, closed, panel, opened].flatMap(({ min, max }) => [min, max]),
  ]);
  const front: number = gap - Math.min(panel.min.z, opened.min.z, -wall / 2);
  const face: number = front + wall / 2;
  const outer: number = landing ? gap + landing.depth : face;
  const reach = Math.max(cab.max.z, closed.max.z) + offset.position.z;
  if (gap > 0 && gap + eps < reach)
    fail(["gap"], "The car projects " + reach + " m beyond its sill");
  const inner = Math.max(Math.abs(Math.min(cab.min.x, closed.min.x) + offset.position.x),
    Math.max(cab.max.x, closed.max.x) + offset.position.x, -opened.min.x, opened.max.x, fill.width / 2) + (shaft?.clearance ??
      0);
  const span = 2 * (inner + wall);
  const full = landing?.width ?? span;
  if (
    landing &&
    (full < width ||
    outer <= face ||
    landing.thickness <= 0 ||
    (!shaft &&
    landing.width === undefined))
  )
    fail(["landing"], "The slab must span the aperture and extend beyond the front wall");
  if (shaft && (shaft.pit + eps < -Math.min(cab.min.y, closed.min.y) - offset.position.y ||
    shaft.clearance < 0 || shaft.overhead < 0 || shaft.pit < 0)) fail(["shaft"], "Insufficient pit or shaft clearance");
  const stops: IAutoMovieEnvironmentFixture.IStop[] = [];
  const emit: (() => void)[] = [];
  const button = call &&
    builder.attempt([...field, "call"], () => prepareButton(call));

  function prepareButton(spec: NonNullable<typeof call>) {
    const plate = lookup(id, spec.model);
    if (!shaft && spec.x === undefined)
      fail(["call", "x"], "State a horizontal call-plate offset");
    const press = builder.modelSites(plate).get(spec.press);
    if (!press)
      throw new EnvironmentFault([...field, "call", "press"], "Missing press site");
    return {
      plate,
      press,
      px: spec.x ?? (span + fill.width) / 4,
      py: environmentDimension(plate.publication, spec.y),
    };
  }
  const rows = declared.flatMap(
    (stop) => builder.attempt([...field, "stops", stop.id, "at"], () => [prepareStop(stop)]) ?? [],
  );

  function prepareStop(
    { id: name, at }: IAutoMovieEnvironmentLift["stops"][number],
  ) {
    const target = at.type === "anchor"
      ? relative(builder.anchor(at.anchor))
      : environmentFrame({ x: 0, y: at.height, z: 0 });
    const { x, y, z } = target.position;
    const near = Math.max(eps, placeWeldDistance([target.position]));
    if (Math.abs(x) > near || Math.min(Math.abs(z), Math.abs(z - gap), Math.abs(z - front)) > near ||
      target.rotation.x || target.rotation.z || Math.min(Math.abs(target.rotation.y), Math.abs(target.rotation.w)) > weldDistance(1))
      fail(["stops", name, "at", "anchor"], "Misaligned sill by " + x + " m along +X and " + z + " m along +Z");
    const key: Path = [id, "stops", name];
    const known = at.type === "anchor" && !landing
      ? builder.landings.get(qualify(at.anchor))
      : qualify(key);
    if (!known) fail(["stops", name], "Name a landing or a building floor");
    const spaceId: string = known ?? qualify(key);
    const sill = world(environmentFrame({ x: 0, y, z: 0 }));
    const door = world(environmentFrame({ x: 0, y, z: front }));
    const approach = world(environmentFrame({ x: 0, y, z: outer }));
    const portal: Portal = {
      id: qualify([...key, "opening"]),
      frame: sill,
      spaceId,
      width,
      height,
      kind: "lift",
    };
    const occupied = name ===
      (names.has(body.rest.stop) ? body.rest.stop : declared[0]!.id);
    const open = occupied && body.rest.doors === "open";
    publish([id, name], sill);
    publish([id, name, "approach"], approach);
    builder.landings.set(qualify([id, name]), spaceId);
    builder.landings.set(qualify([id, name, "approach"]), spaceId);
    const staged = open ? (doors.poses?.get("doors") ?? doors) : doors;
    builder.sites([...key, "doors"], door, staged);
    stops.push({
      id: name,
      portalId: portal.id,
      frame: sill,
      occupied,
      open,
      doorId: "stops/" + name + "/opening",
    });
    const doorPath: Path = [...key, "opening"];
    publish(doorPath, door);
    pathNode(state.fixtures, doorPath).value = { id: portal.id, kind: "opening", entryId: qualify([...key, "doors"]),
      frame: door, jointIds: body.doors.joints ?? [], stops: [] };
    emit.push(() => {
      builder.place([...key, "doors"], door, staged);
      for (const leaf of fill.operation?.panels ?? []) state.sweeps.panels.push({
        building: owner, opening: "stops/" + name + "/opening", leaf,
        frame: prepareCompose(door)(environmentFrame(fill.origins.get(leaf.element)!)),
      });
    });
    if (button) {
      const { plate, press, px, py } = button;
      const seat = world(environmentFrame({ x: px, y: y + py, z: face }));
      publish([id, name, "call"], prepareCompose(seat)(press));
      emit.push(() => builder.place([...key, "call"], seat, plate));
    }
    if (landing) emit.push(() => {
      const { thickness, finish } = landing;
      const path: Path = [...key, "landing"];
      const outline = { type: "rectangle", x: -full / 2, z: gap, width: full, depth: landing.depth } as const;
      const { scene, shapes } = environmentMass(qualify(path), { type: "mass", outline, height: thickness, finish });
      scene.affordances = (["floor", "sill"] as const).map((site) => ({
        id: site, kind: "surface", extent: null, width: site === "floor" ? full : width,
        depth: site === "floor" ? outer - face : face - gap,
        frame: of({ x: 0, y: thickness, z: (face + (site === "floor" ? outer : gap)) / 2 }, environmentFrame().rotation),
      }));
      builder.built(path, world(environmentFrame({ x: 0, y: y - thickness, z: 0 })), scene, shapes, finish.material);
      builder.space(spaceId, key, scene.affordances.map((site) => {
        const ring = environmentOutline({ type: "rectangle", x: -site.width! / 2, z: site.frame.translation.z - site.depth! / 2,
          width: site.width!, depth: site.depth! }, environmentFrame()).boundary;
        return { ...environmentPatch(spaceId, spaceId, { id: site.id, kind: "floor", polygon: ring,
          height: { kind: "constant", value: 0 }, material: finish.material }, sill, true), ...(site.id === "sill" ? { headroom: height } : {}) };
      }));
    });
    return { name, y, sill, portal };
  }
  // Every stop that it has none for is told.
  if (!rows.length)
    throw new EnvironmentFault([...field, "stops"], "No stop stands", undefined, undefined, undefined, undefined, true);
  const sorted = [...rows].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; ++i) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    if (curr.y - prev.y < fill.height + (landing?.thickness ?? 0))
      fail(["stops", curr.name, "at"], 'Insufficient height above "' + prev.name + '"');
  }
  const restFrame = rows[Math.max(
    0,
    rows.findIndex((s) => s.name === body.rest.stop),
  )]!.sill;
  const cabin = prepareCompose(restFrame)(offset);
  const posed = body.rest.doors === "open"
    ? (car.poses?.get("cab") ?? car)
    : car;
  publish([id, "cab"], cabin);
  builder.sites([id, "cab"], cabin, posed);
  pathNode(state.fixtures, [id]).value = { id: owner, kind: "lift", entryId: qualify([id, "cab"]),
    frame: restFrame, stops, jointIds: body.car.joints ?? [] };
  return () => {
    if (shaft) {
      const back = Math.min(cab.min.z, closed.min.z) + offset.position.z -
        shaft.clearance;
      const bottom = sorted[0]!.y - shaft.pit;
      const top = sorted[sorted.length -
        1]!.y +
        Math.max(cab.max.y, closed.max.y) +
        offset.position.y +
        shaft.overhead;
      if (top < sorted[sorted.length -
        1]!.y + fill.height)
        fail(["shaft"], "Shaft too low for the top doors");
      const innerFront = front - wall / 2;
      let index: number = 0;
      section(-span / 2, back - wall, span, wall, bottom, top);
      for (const x of [-span / 2, inner])
        section(x, back, wall, innerFront - back, bottom, top);
      for (const x of [-span / 2, fill.width / 2])
        section(x, innerFront, (span - fill.width) / 2, wall, bottom, top);
      let low = bottom;
      for (const row of sorted) {
        section(-fill.width / 2, innerFront, fill.width, wall, low, row.y);
        low = row.y + fill.height;
      }
      section(-fill.width / 2, innerFront, fill.width, wall, low, top);

      function section(
        x: number,
        z: number,
        width: number,
        depth: number,
        low: number,
        high: number,
      ): void {
        if (low >= high || width <= 0 || depth <= 0) return;
        const path: Path = [id, "walls", String(index++)];
        const { scene, shapes } = environmentMass(qualify(path), {
          type: "mass",
          finish: shaft!.finish,
          outline: { type: "rectangle", x, z, width, depth },
          height: high - low,
        });
        builder.built(
          path,
          world(environmentFrame({ x: 0, y: low, z: 0 })),
          scene,
          shapes,
          shaft!.finish.material,
        );
      }
    }
    builder.place([id, "cab"], cabin, posed, undefined, [], true);
    for (const build of emit) builder.attempt(field, build);
    for (let i = 1; i < sorted.length; ++i) {
      const a = sorted[i - 1]!.portal;
      const b = sorted[i]!.portal;
      routeLink(
        state,
        owner + "/travel",
        a,
        b,
        [
          {
            kind: "lift",
            width,
            height,
            availableStart: null,
            points: [a.frame.position, b.frame.position],
            spaceId: a.spaceId,
            surfaceId: null,
          },
        ],
        "both",
        owner,
      );
    }
  };

  function fail(path: string[], reason: string): void {
    builder.report(new EnvironmentFault([...field, ...path], reason));
  }
}
