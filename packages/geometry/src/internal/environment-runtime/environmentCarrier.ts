import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentMechanism,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentTrack,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import {
  inverse,
  prepareCompose,
  prepareRelative,
} from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICarrier } from "./ICarrier";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { ICarrierHole } from "./ICarrierHole";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IStandingBody } from "./IStandingBody";
import { carrierBends } from "./carrierBends";
import { carrierBoxes } from "./carrierBoxes";
import { carrierPairOutlines } from "./carrierPairOutlines";
import { carrierRun } from "./carrierRun";
import { carrierWalls } from "./carrierWalls";
import { environmentDimension } from "./environmentDimension";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";
import { environmentSolid } from "./environmentSolid";
import { leafSweeps } from "./leafSweeps";
import { openingFill } from "./openingFill";
import { placedJoints } from "./placedJoints";
import { readCarrier } from "./readCarrier";
import { renameCoupling } from "./renameCoupling";
import { resolveEnvironmentCoupling } from "./resolveEnvironmentCoupling";
import { resolveModelControls } from "./resolveModelControls";
import { routeLink } from "./routeLink";
import { uprightFrame } from "./uprightFrame";

/**
 * Lay the way of a carrier with its cars, stops, sections and walls.
 *
 * Cars, landings and doors that meet stand as stated and are told. The door
 * pockets keep clear of the resting panels.
 *
 * @reference [Pascal Editor](https://github.com/pascalorg/editor): door pockets
 *   clear of resting panels
 */
export function environmentCarrier(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentCarrier, frame: IAutoMovieRigidTransform,
): () => void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type Extent = IAutoMovieModelProducts.IExtent;
  type Portal = IAutoMovieEnvironmentRouteGraph.IPortal;
  type Side = "-x" | "+x" | "-y" | "+y";
  interface IStand extends ICarrier.IStop {
    /** Metres along the way as the content counts them. */
    readonly at: number;
    readonly doors: ReturnType<typeof readDoors> | null;
    readonly gap: number;
    /** From the car's edge to the outer face of the wall, or to the landing without one. */
    readonly face: number;
    readonly centre: number;
    readonly width: number;
    readonly height: number | null;
  }
  const { state, qualify, publish, report } = builder;
  const field = ["entries", id, "content"];
  const owner: string = qualify([id]);
  const world = prepareCompose(frame);
  const local = prepareRelative(frame);
  const { course, cars, stops: read, names } = readCarrier(builder, id, body);
  const line = "direction" in body.way ? body.way : null;
  const emit: (() => void)[] = [];
  const stands: IStand[] = read.flatMap(
    (stop) => builder.attempt([...field, "stops", stop.stop.id], () => [prepareStop(stop)]) ?? [],
  );
  const services = new Map(cars.map((row) => [row, [] as IStand[]]));
  for (const stand of stands)
    for (const row of stand.served.keys()) services.get(row)!.push(stand);
  const rests = new Map<ICarrier.ICar, { at: number; stop: IStand | null }>(
    cars.map((row) => [row, restOf(row)]),
  );
  // Keep the declared rests for the track, travel limits and admission checks.
  // A stop is occupied by the sampled coordinate, even on a self-crossing way.
  const occupied = new Map<ICarrier.ICar, IStand | null>();
  const drives = new Map<ICarrier.ICar, readonly string[]>();
  const openDoors = new Set<IStand>();
  const boarding = new Map<ICarrier.ICar, ReturnType<typeof passage>>();
  for (const stand of stands)
    if (stand.doors && landingOpen(stand)) openDoors.add(stand);
  for (const row of cars) {
    const rest = rests.get(row)!;
    const slide = builder.postureAt?.([id, row.car.id])?.slide;
    const stand = slide === undefined || slide === rest.at ? rest.stop :
      services.get(row)!.find(({ at }) => slide === at ||
        course.closed && Math.abs(slide - at) === course.length) ?? null;
    occupied.set(row, stand);
    const entrance = stand?.stop.entrance;
    const names = entrance !== undefined && row.car.entrances && Object.hasOwn(row.car.entrances, entrance)
      ? row.car.entrances[entrance]!.joints : row.car.joints;
    drives.set(row, resolveModelControls(row.model, names).jointIds);
    if (stand && (!stand.doors || openDoors.has(stand)) && carOpen(row))
      boarding.set(row, passage(stand.served.get(row)!, stand.doors));
  }

  const [starts, ends]: [number, number] = extent();
  const { path, table, start } = course.lay(starts, ends);
  const { length } = table;
  const along = (at: number): number => at - start;
  // The box of the cars in the frame of the way, wherever they are on a line and at rest on a path.
  const casing = body.casing && cars.length
    ? (builder.attempt([...field, "casing"], () => prepareCasing(body.casing!)) ?? null)
    : null;

  const platforms: IPathTree<string | number | undefined, string> = {
    next: new Map(),
  };
  const slabs: { readonly name: string; readonly frame: IAutoMovieRigidTransform; readonly box: Extent }[] = [];
  const portals = new Map<IStand, Portal>();
  for (const stand of stands)
    builder.attempt([...field, "stops", stand.stop.id], () => layStop(stand));
  const fixed = new Map<ICarrier.ICar, IAutoMovieRigidTransform>();
  for (const row of cars) builder.attempt([...field, "cars", row.car.id], () => {
    const key: Path = [id, row.car.id];
    const rest = world(poseOf(row, rests.get(row)!.at));
    const pose: IAutoMovieRigidTransform = builder.postureAt?.(key)?.frame ?? rest;
    const model = row.car.open ? row.opened : row.model;
    fixed.set(row, rest);
    publish(key, pose);
    builder.sites(key, pose, model);
    emit.push(() => builder.place(key, pose, model, undefined, [], true));
    pathNode(state.fixtures, key).value = fixture(key, pose, [row], row);
  });
  const lead: ICarrier.ICar | undefined = cars.find((row) => fixed.has(row));
  if (lead)
    pathNode(state.fixtures, [id]).value =
      { ...fixture([id, lead.car.id], builder.postureAt?.([id, lead.car.id])?.frame ?? fixed.get(lead)!, cars, lead),
        id: owner };
  // Ways are scoped by the unique carrier entry. Their first serving car publishes them.
  const namedWays = new Set<IStand | null>();
  for (const row of cars) if (fixed.has(row)) slide(row);
  const owned = (
    joint: IAutoMovieEnvironmentCoupling.IJoint,
  ): IAutoMovieEnvironmentCoupling.IJoint =>
    ({ thing: [id, ...joint.thing], joint: joint.joint });
  const trackCouplings: IAutoMovieEnvironmentCoupling.IResolved[] = [];
  for (const [i, coupling] of (body.couplings ?? []).entries()) {
    const lowered = resolveEnvironmentCoupling(coupling);
    if (!lowered.success) {
      for (const err of lowered.errors) {
        report(
          new EnvironmentFault(
            [...field, "couplings", i, ...couplingPathSegments(err.path)],
            err.reason,
          ),
        );
      }
      continue;
    }
    trackCouplings.push(lowered.value);
    builder.couplings.push({
      coupling: renameCoupling(lowered.value, owned),
      segments: [...field, "couplings", i],
    });
  }
  const baseTrack: IAutoMovieEnvironmentTrack = {
    id: owner,
    frame,
    path,
    length,
    rest: Object.fromEntries(cars.map((row) => [row.car.id, along(rests.get(row)!.at)])),
    stops: Object.fromEntries(stands.map(({ stop, at }) => [stop.id, along(at)])),
    ...(trackCouplings.length > 0 ? { couplings: trackCouplings } : {}),
  };
  pathNode(state.tracks, [id]).value = baseTrack;

  return () => {
    const rails: IAutoMoviePhysicalShape[] = [];
    const trackSections: IAutoMovieEnvironmentTrack.ISection[] = [];
    for (const section of body.sections ??
      []) builder.attempt([...field, "sections", section.id], () => {
      if (!section.id.trim() || names.has(section.id))
        throw new RangeError("Repeated, blank or reserved id of a section");
      names.add(section.id);
      const sectionId: string = section.id;
      const { segments } = section;
      const counted: boolean = segments === undefined || Number.isSafeInteger(segments) && segments > 0 && segments <= 0xffffffff;
      if (!counted)
        report(new EnvironmentFault([...field, "sections", sectionId, "segments"], "Expected a positive whole count"));
      if (section.pair !== undefined && section.outlines !== undefined) {
        report(
          new EnvironmentFault(
            [...field, "sections", sectionId, "pair"],
            "A carrier section cannot declare both outlines and pair.",
          ),
        );
        return;
      }
      const sourceOutlines = section.pair !== undefined
        ? carrierPairOutlines(section.pair, (key, reason) =>
            report(new EnvironmentFault([...field, "sections", sectionId, "pair", key], reason)),
          )
        : (section.outlines ?? null);
      if (sourceOutlines === null) {
        if (section.pair === undefined)
          report(new EnvironmentFault([...field, "sections", sectionId, "outlines"], "A carrier section must declare either outlines or pair."));
        return;
      }
      const shapes = build([id, section.id], section.finish, sourceOutlines.flatMap((
        outline,
        i,
      ) =>
        carrierRun(table, outline, 0, length, counted ? segments : undefined, (
          reason,
        ) =>
          fail(["sections", section.id, "outlines", i], reason))));
      for (const shape of shapes) rails.push(shape);
      if (shapes.length > 0)
        trackSections.push({ id: section.id, outlines: sourceOutlines });
    });
    if (trackSections.length > 0) {
      pathNode(state.tracks, [id]).value = {
        ...baseTrack,
        sections: trackSections,
      };
    }
    separate(rails);
    if (casing) builder.attempt([...field, "casing"], () =>
      build([id, "walls"], body.casing!.finish, carrierWalls(body.casing!, casing.inner, casing.holes, 0, length)
        .flatMap(({ outline, from, to }) => carrierRun(table, outline, from, to))));
    for (const action of emit) builder.attempt(field, action);
    for (const portal of portals.values()) if (portal.width > 0) state.portals.push(portal);
    link();
  };

  /** Name the way of a car, and how far it is past each stop. */
  function slide(row: ICarrier.ICar): void {
    const { mechanism: { joints, laws, slides, ways } } = state;
    const { car, offset } = row;
    const { at: rest } = rests.get(row)!;
    const [least, most]: [number, number] = [start, start + length];
    const name = (stand: IStand | null): string => {
      const thing: Path = stand ? [id, "stops", stand.stop.id] : [id];
      const from: number = stand?.at ?? 0;
      const joint: string = qualify([...thing, car.id]);
      if (!namedWays.has(stand)) {
        namedWays.add(stand);
        ways.push({ path: thing });
      }
      joints.push({
        id: joint,
        thing,
        joint: car.id,
        rest: [rest - from],
        driven: false,
        axes: [
          {
            channel: "slide",
            unit: "m",
            direction: { x: 0, y: 0, z: 1 },
            range: [least - from, most - from],
          },
        ],
      });
      return joint;
    };
    const whole: string = name(null);
    const model = car.open ? row.opened : row.model;
    slides.push({
      id: whole,
      car: [id, car.id],
      frame,
      offset,
      way: body.way,
      ...(body.level === undefined ? {} : { level: body.level }),
      state: Object.fromEntries(
        placedJoints(qualify, [id, car.id], model).flatMap(
          (joint) => (joint.driven ? [] : [[joint.joint, joint.rest]]),
        ),
      ),
    });
    for (const stand of services.get(row)!)
      laws.push({ id: name(stand), reversible: true, terms: [{ type: "table", id: whole,
        table: [least, most].map((leader) => ({ leader, follower: leader - stand.at })) }] });
  }

  function fail(where: readonly (string | number)[], reason: string): void {
    report(new EnvironmentFault([...field, ...where], reason));
  }

  function poseOf(row: ICarrier.ICar, at: number): IAutoMovieRigidTransform {
    return prepareCompose(course.car(at))(row.offset);
  }

  /** The edge of the car held at a stop, in the content's frame. */
  function edgeOf(
    { carried }: ICarrier.IStop,
    at: number,
    coming: boolean = false,
  ): IAutoMovieRigidTransform {
    return prepareCompose(course.car(at, coming))(carried);
  }

  /** The nearest place on the way. */
  function reach(value: number, where: readonly string[]): number {
    if (course.length === null || value >= 0 && value <= course.length)
      return value;
    report(
      new EnvironmentFault([...field, ...where], "Outside the way", {
        kind: "range",
        minimum: 0,
        maximum: course.length,
        unit: "m",
      }),
    );
    return Math.min(course.length, Math.max(0, value));
  }

  function prepareStop(row: ICarrier.IStop): IStand {
    const { stop, edge } = row;
    const where = ["stops", stop.id];
    const doors = stop.doors ? readDoors(stop.doors, where) : null;
    if ((stop.gap ?? 0) < 0) fail([...where, "gap"], "Negative gap");
    const gap: number = Math.max(0, stop.gap ?? 0);
    const front: number = doors ? gap - doors.behind : gap;
    const face: number = doors ? front + doors.wall / 2 : gap;
    if (stop.landing && (stop.landing.depth <= 0 || stop.landing.thickness <= 0 ||
      stop.landing.length !== undefined && stop.landing.length <= 0))
      throw new EnvironmentFault([...field, ...where, "landing"], "Expected positive sizes");
    if (stop.landing && gap + stop.landing.depth <= face)
      fail([...where, "landing", "depth"], "The landing ends inside the wall with the doors, at " + face + " m");
    const at: number = typeof stop.at === "number"
      ? reach(stop.at, [...where, "at"])
      : anchored(row, stop.at, Math.max(gap + (stop.landing?.depth ?? 0), face));
    return { ...row, at, doors: doors && { ...doors, front }, gap, face, ...passage(edge, doors) };
  }

  function passage(edge: ICarrierEdge, doors: IStand["doors"]) {
    if (!doors) return { centre: 0, width: edge.width, centred: edge.width, height: edge.height };
    const clear = doors.fill.passage;
    if (!clear) return { centre: 0, width: 0, centred: 0, height: edge.height };
    const left: number = Math.max(-edge.width / 2, clear.z - clear.x / 2);
    const right: number = Math.min(edge.width / 2, clear.z + clear.x / 2);
    return {
      centre: (left + right) / 2,
      width: Math.max(0, right - left),
      centred: 2 * Math.max(0, Math.min(-left, right)),
      height: Math.min(edge.height ?? Infinity, clear.y),
    };
  }

  function readDoors(
    { fill: declared, wall: stated }: NonNullable<ICarrier.IStop["stop"]["doors"]>,
    where: readonly string[],
  ) {
    if (stated <= 0)
      fail([...where, "doors", "wall"], "Expected positive thickness");
    const wall: number = Math.max(0, stated);
    const path: Path = [id, ...where, "doors"];
    const poseKey: string = [...where, "doors"].join("/");
    const fill = openingFill(
      builder,
      id,
      declared,
      [...field, ...where, "doors", "fill"],
      (base) => builder.poseAt?.(path, base) ?? base.poses?.get(poseKey),
    );
    const model = fill.model!;
    if (!fill.clear)
      fail([...where, "doors", "fill", "aperture"], "Nothing passes these doors");
    // The declaration places the wall. A sampled leaf moves in its doorway and leaves the wall where it is.
    const declaredOpen = model.poses?.get(poseKey) ?? model;
    const opened = builder.poseAt?.(path, model) ?? declaredOpen;
    const boxes: readonly Extent[] = (declaredOpen === model ? [model] : [model, declaredOpen])
      .map(builder.extent);
    return {
      fill,
      model,
      opened,
      wall,
      boxes,
      front: 0,
      behind: Math.min(-wall / 2, ...boxes.map(({ min }) => min.z)),
    };
  }

  /** Where on the way the car comes nearest to an anchor. */
  function anchored(row: ICarrier.IStop, path: Path, deep: number): number {
    const target = local(builder.anchor(path));
    const at: number = course.nearest(target.position, row.carried.position);
    const off = prepareRelative(edgeOf(row, at))(target);
    const { x, y, z } = off.position;
    const eps: number = placeWeldDistance([
      target.position,
      row.carried.position,
    ]);
    if (Math.abs(x) > eps || Math.abs(y) > eps || z < -eps || z > deep + eps)
      fail(["stops", row.stop.id, "at"], "The anchor lies " + x + " m along the car's edge, " + y + " m over it and " + z + " m out of it");
    if (
      Math.max(Math.abs(off.rotation.x), Math.abs(off.rotation.z), Math.min(Math.abs(off.rotation.y), Math.abs(off.rotation.w))) >
      weldDistance(1)
    )
      fail(["stops", row.stop.id, "at"], "The anchor does not face along the car's edge");
    return at;
  }

  function restOf(row: ICarrier.ICar): { at: number; stop: IStand | null } {
    const { car } = row;
    const served = services.get(row)!;
    const where = ["cars", car.id, "rest"];
    const { rest } = car;
    if (typeof rest === "number") {
      const at: number = reach(rest, where);
      const same = (other: number): boolean => at === other ||
        course.closed && Math.abs(at - other) === course.length;
      return {
        at,
        stop: served.find((stand) => same(stand.at)) ?? null,
      };
    }
    const stop: IStand | undefined = served.find(
      (stand) => stand.stop.id === rest,
    );
    if (!stop) {
      report(
        new EnvironmentFault([...field, ...where], "Name a stop of this car", {
          kind: "alternatives",
          values: served.map(
            (stand) => stand.stop.id,
          ),
        }),
      );
      return { at: served[0]?.at ?? 0, stop: null };
    }
    return { at: stop.at, stop };
  }

  /** How far the way goes. */
  function extent(): [number, number] {
    if (!line) return [0, course.length!];
    const places: number[] = [
      ...stands.map(({ at }) => at),
      ...[...rests.values()].map(({ at }) => at),
    ];
    if (!places.length) places.push(0);
    const boxes: Extent[] = cars.map((row) => boxOnWay(row, 0));
    for (const key of ["before", "after"] as const)
      if ((line[key] ?? 0) < 0) fail(["way", key], "Negative length");
    const low: number = Math.min(...places) + Math.min(0, ...boxes.map((
      { min },
    ) => min.z)) -
      Math.max(0, line.before ?? 0);
    const high: number = Math.max(...places) +
      Math.max(0, ...boxes.map((
      { max },
    ) => max.z)) +
      Math.max(0, line.after ?? 0);
    return [low, high > low ? high : low + 1];
  }

  /** The box of a car in the frame of the way below it. */
  function boxOnWay(row: ICarrier.ICar, at: number): Extent {
    const { position, rotation } = prepareCompose(inverse(course.frame(at)))(
      poseOf(row, at),
    );
    return placedExtent(row.box, of(position, rotation));
  }

  function prepareCasing(
    declared: NonNullable<IAutoMovieEnvironmentCarrier["casing"]>,
  ) {
    if (declared.wall <= 0)
      throw new EnvironmentFault([...field, "casing", "wall"], "Expected positive thickness");
    if (declared.clearance < 0)
      fail(["casing", "clearance"], "Negative clearance");
    const clearance: number = Math.max(0, declared.clearance);
    const inner: Extent = {
      min: { x: Infinity, y: Infinity, z: 0 },
      max: { x: -Infinity, y: -Infinity, z: 0 },
    };
    const widen = (axis: "x" | "y", low: number, high: number): void => {
      inner.min[axis] = Math.min(inner.min[axis], low - clearance);
      inner.max[axis] = Math.max(inner.max[axis], high + clearance);
    };
    for (const row of cars) {
      const { min, max } = boxOnWay(row, rests.get(row)!.at);
      widen("x", min.x, max.x);
      widen("y", min.y, max.y);
    }
    const holes = new Map<Side, ICarrierHole[]>();
    const walls = new Map<Side, number>();
    const across = new Map<IStand, { axis: "x" | "y"; middle: number }>();
    for (const stand of stands) {
      const here = prepareCompose(inverse(course.frame(stand.at)))(
        edgeOf(stand, stand.at),
      );
      const out: IAutoMovieVector3 = rotateVector(here.rotation, {
        x: 0,
        y: 0,
        z: 1,
      });
      const axis: "x" | "y" = Math.abs(out.x) >= Math.abs(out.y) ? "y" : "x";
      across.set(stand, { axis, middle: here.position[axis] });
      if (
        !stand.doors ||
        Math.abs(out.z) > Math.max(Math.abs(out.x), Math.abs(out.y))
      )
        continue;
      const { fill, boxes, front, wall } = stand.doors;
      const door = prepareCompose(here)(
        environmentFrame({ x: 0, y: 0, z: front }),
      );
      const half: number = fill.width / 2;
      const hole: Extent = placedExtent(
        {
          min: { x: -half, y: 0, z: 0 },
          max: { x: half, y: fill.height, z: 0 },
        },
        of(door.position, door.rotation),
      );
      for (
        const box of
        [hole, ...boxes.map((one) => placedExtent(one, of(door.position, door.rotation)))]
      )
        widen(axis, box.min[axis], box.max[axis]);
      const facing: "x" | "y" = axis === "x" ? "y" : "x";
      const side = (out[facing] < 0 ? "-" + facing : "+" + facing) as Side;
      const inside: number = dot(door.position, out) - wall / 2;
      const known: number | undefined = walls.get(side);
      if (
        known !== undefined &&
        Math.abs(known - inside) > placeWeldDistance([door.position])
      )
        fail(["stops", stand.stop.id, "doors"], "Its wall lies " + Math.abs(known - inside) + " m from the one of the other doors on this side");
      walls.set(side, Math.max(known ?? -Infinity, inside));
      const row: ICarrierHole = {
        stop: stand.stop.id,
        from: along(stand.at) + hole.min.z,
        to: along(stand.at) + hole.max.z,
        low: hole.min[axis],
        high: hole.max[axis],
      };
      const group: ICarrierHole[] = holes.get(side) ?? [];
      const eps: number = weldDistance(length);
      for (const other of group) {
        const depth: number = Math.min(
          row.to - other.from,
          other.to - row.from,
          row.high - other.low,
          other.high - row.low,
        );
        if (depth > eps)
          fail(["stops", stand.stop.id, "at"], 'Its doors overlap those of "' + other.stop + '" by ' + depth + " m");
      }
      if (row.from < -eps || row.to > length + eps)
        fail(["way"], 'The way ends inside the doors of "' + stand.stop.id + '"');
      group.push(row);
      holes.set(side, group);
    }
    for (const [side, at] of walls) {
      const axis = side.endsWith("x") ? "x" : "y";
      if (side.startsWith("-")) inner.min[axis] = -at;
      else inner.max[axis] = at;
    }
    const wide = (stand: IStand): number => {
      const { axis, middle } = across.get(stand)!;
      const shut = (side: Side): number => declared.open?.includes(side)
        ? 0
        : declared.wall;
      return 2 *
        Math.max(middle - inner.min[axis] + shut(axis === "x" ? "-x" : "-y"), inner.max[axis] - middle + shut(axis === "x" ? "+x" : "+y"));
    };
    return { inner, holes, wide };
  }

  function layStop(stand: IStand): void {
    const { stop, edge, doors, gap, face, width, height } = stand;
    const key: Path = [id, "stops", stop.id];
    const sill: IAutoMovieRigidTransform = world(edgeOf(stand, stand.at));
    if (
      Math.max(Math.abs(sill.rotation.x), Math.abs(sill.rotation.z)) >
      weldDistance(1)
    )
      fail(["stops", stop.id], "The car's edge leans there, so what stands before it is laid level");
    const level = uprightFrame(sill);
    const before = prepareCompose(level);
    const { landing } = stop;
    const outer: number = landing ? Math.max(face, gap + landing.depth) : face;
    publish(key, level);
    publish(
      [...key, "approach"],
      before(environmentFrame({ x: 0, y: 0, z: outer })),
    );
    const wide: number = Math.max(
      edge.width,
      landing?.length ?? casing?.wide(stand) ?? edge.width,
    );
    const known: string | undefined = landing || typeof stop.at === "number"
      ? undefined
      : builder.landings.get(qualify(stop.at));
    if (!landing && known === undefined)
      fail(["stops", stop.id], "It leads to no floor. State a landing or stop at the anchor of one");
    let spaceId: string = known ?? qualify(key);
    if (landing) {
      const { thickness, finish } = landing;
      const outline = {
        type: "rectangle",
        x: -wide / 2,
        z: gap,
        width: wide,
        depth: landing.depth,
      } as const;
      const ring = environmentOutline(outline, level).boundary;
      const platform = pathNode(platforms, [
        thickness,
        finish.color,
        finish.metallic,
        finish.roughness,
        finish.material,
        ...ring.flatMap(({ x, y, z }) => [x, y, z]),
      ]);
      platform.value ??= spaceId;
      spaceId = platform.value;
      if (spaceId === qualify(key)) {
        slabs.push({
          name: stop.id,
          frame: level,
          box: {
            min: { x: -wide / 2, y: -thickness, z: gap },
            max: { x: wide / 2, y: 0, z: gap + landing.depth },
          },
        });
        const floors = ([["floor", face, outer, wide], ["sill", gap, face, edge.width]] as const)
          .filter(([, from, to]) => to > from);
        emit.push(() => {
          const part: Path = [...key, "landing"];
          const { scene, shapes } = environmentMass(qualify(part), { type: "mass", outline, height: thickness, finish });
          scene.affordances = floors.map(([name, from, to, across]) => ({ id: name, extent: null,
            width: across, depth: to - from, frame: of({ x: 0, y: thickness, z: (from + to) / 2 }, environmentFrame().rotation) }));
          builder.built(part, before(environmentFrame({ x: 0, y: -thickness, z: 0 })), scene, shapes, finish.material);
          builder.space(spaceId, key, floors.map(([name, from, to, across]) => ({
            ...environmentPatch(spaceId, spaceId, { id: name, kind: "floor", height: { kind: "constant", value: 0 }, material: finish.material,
              polygon: environmentOutline({ type: "rectangle", x: -across / 2, z: from, width: across, depth: to - from }, environmentFrame()).boundary }, level, true),
            depth: thickness,
            ...(name === "sill" && height !== null ? { headroom: height } : {}),
          })));
        });
      }
    }
    builder.landings.set(qualify(key), spaceId);
    builder.landings.set(qualify([...key, "approach"]), spaceId);
    portals.set(stand, {
      id: qualify([...key, "opening"]),
      kind: "stop",
      spaceId,
      width,
      height,
      frame: before(environmentFrame({ x: stand.centre, y: 0, z: gap })),
    });
    if (doors) {
      const { fill, front } = doors;
      const door = before(environmentFrame({ x: 0, y: 0, z: front }));
      const inside = prepareCompose(door);
      const model = openDoors.has(stand) ? doors.opened : doors.model;
      const opening: Path = [...key, "opening"];
      builder.sites([...key, "doors"], door, model);
      publish(opening, door);
      if (fill.clear) for (
        const [name, x, y] of
        [["left", -fill.clear.x / 2, 0], ["right", fill.clear.x / 2, 0], ["head", 0, fill.clear.y]] as const
      )
        publish([...opening, "clear", name], inside(environmentFrame({ x: fill.clear.z + x, y, z: 0 })));
      let passageWidth = 0;
      for (const row of stand.served.keys())
        if (occupied.get(row) === stand)
          passageWidth = Math.max(passageWidth, boarding.get(row)?.centred ?? 0);
      pathNode(state.fixtures, opening).value = { id: qualify(opening), entryId: qualify([...key, "doors"]),
        frame: door, passageWidth, jointIds: fill.leaves.map((leaf) => leaf.id), stops: null };
      emit.push(() => {
        builder.place([...key, "doors"], door, model);
        for (const leaf of leafSweeps(fill.leaves, inside))
          state.sweeps.leaves.push({ placement: qualify([...key, "doors"]), within: [qualify([id, "walls"])], ...leaf });
      });
    }
    const fitted = new Set<string>(["landing", "doors", "opening", "approach"]);
    for (const fitting of stop.fittings ??
      []) builder.attempt([...field, "stops", stop.id, "fittings", fitting.id], () => {
      if (!fitting.id.trim() || fitted.has(fitting.id))
        throw new RangeError("Repeated, blank or reserved id of a fitting");
      fitted.add(fitting.id);
      const model = builder.lookup(id, fitting.model);
      const site = fitting.site === undefined ? environmentFrame() : builder.modelSites(model).get(fitting.site);
      if (!site)
        fail(["stops", stop.id, "fittings", fitting.id, "site"], "Missing site, so the anchor lies at the origin of the model");
      const seat = before(environmentFrame({
        x: fitting.x ?? (wide + (doors?.fill.width ?? width)) / 4,
        y: environmentDimension(model.publication, fitting.y),
        z: face,
      }));
      publish([...key, fitting.id], prepareCompose(seat)(site ?? environmentFrame()));
      emit.push(() => builder.place([...key, fitting.id], seat, model));
    });
  }

  function landingOpen(stand: IStand): boolean {
    if (!stand.doors) return true;
    if (builder.postureAt?.([id, "stops", stand.stop.id, "doors"])) return stand.width > 0;
    for (const row of stand.served.keys())
      if (rests.get(row)!.stop === stand && row.car.open) return true;
    return false;
  }

  function carOpen(row: ICarrier.ICar): boolean {
    const ids = drives.get(row)!;
    if (!ids.length) return true;
    const state = builder.postureAt?.([id, row.car.id])?.sample.state;
    if (!state) return !!row.car.open;
    return ids.some((joint) => {
      if (!Object.hasOwn(state, joint)) return false;
      const values = state[joint];
      return row.model.joints.find(({ id }) => id === joint)?.axes.some((axis, i) => {
        const value = values?.[i];
        if (value === undefined) return false;
        const delta = value - (axis.home ?? 0);
        return axis.unit === "deg" ? delta % 360 !== 0 : delta !== 0;
      });
    });
  }

  function fixture(
    key: Path, pose: IAutoMovieRigidTransform, rows: readonly ICarrier.ICar[], car: ICarrier.ICar,
  ): IAutoMovieEnvironmentMechanism {
    return {
      id: qualify(key),
      entryId: qualify(key),
      frame: pose,
      jointIds: drives.get(car)!,
      stops: stands.filter((stand) => portals.has(stand) && rows.some((row) => stand.served.has(row))).map((
        stand,
      ) => {
        const here = rows.filter((row) => occupied.get(row) === stand);
        return {
          id: stand.stop.id,
          portalId: portals.get(stand)!.id,
          frame: uprightFrame(world(edgeOf(stand, stand.at))),
          doorId: stand.doors ? "stops/" + stand.stop.id + "/opening" : null,
          occupied: here.length > 0,
          // Where nothing opens, a car that stands there is open.
          open: here.some((row) => (boarding.get(row)?.width ?? 0) > 0),
        };
      }),
    };
  }

  /** Tell which cars meet at rest, and which landings stand in each other or in the way of a car. */
  function separate(rails: readonly IAutoMoviePhysicalShape[]): void {
    const sides: readonly number[] = cars.flatMap(({ closed: { min, max } }) => [max.x - min.x, max.y - min.y, max.z - min.z])
      .filter((side) => side > 0);
    // Half the least side of a car is short enough that no two neighbouring boxes leave a hole.
    const stride: number = sides.length ? Math.min(...sides) / 2 : length;
    const count: number = Math.max(1, Math.ceil(length / stride));
    const boxes: readonly IStandingBody[] = carrierBoxes([
      ...cars.map(({ closed }) => closed),
      ...slabs.map(({ box }) => box),
    ], slabs.length ? rails : []);
    const eps: number = placeWeldDistance(
      slabs.map((slab) => slab.frame.position).concat({ x: length, y: 0, z: 0 }),
    );
    for (const [i, row] of cars.entries()) for (
      const [j, other] of
      cars.slice(0, i).entries()
    ) {
      const [a, b] = [fixed.get(row), fixed.get(other)];
      const depth: number = a && b ? boxes[i]!.depth(a, boxes[j]!, b) : 0;
      if (depth > eps)
        fail(["cars", row.car.id, "rest"], "It stands " + depth + ' m in "' + other.car.id + '"');
    }
    const worst = slabs.map(() => ({ depth: 0, what: "", at: null as number | null }));
    const meet = (
      at: number,
      stands_: IAutoMovieRigidTransform,
      box: IStandingBody,
      what: string,
    ): void => {
      for (const [i, slab] of slabs.entries()) {
        const depth: number = box.depth(
          stands_,
          boxes[cars.length + i]!,
          slab.frame,
        );
        if (depth > worst[i]!.depth) worst[i] = { depth, what, at };
      }
    };
    for (const [i, slab] of slabs.entries())
      for (const [j, other] of slabs.slice(0, i).entries()) {
        const depth: number = boxes[cars.length + i]!.depth(
          slab.frame,
          boxes[cars.length + j]!,
          other.frame,
        );
        if (depth > eps)
          fail(["stops", slab.name, "landing"], "It stands " + depth + ' m in the landing of "' + other.name + '"');
      }
    if (!slabs.length) return;
    // On a line the cars go no farther than their first and last places.
    const places: number[] = [
      ...stands.map(({ at }) => at),
      ...[...rests.values()].map(({ at }) => at),
    ];
    const [least, most]: [number, number] = line
      ? [Math.min(...places), Math.max(...places)]
      : [0, course.length!];
    for (let step: number = 0; step <= count; ++step) {
      const at: number = least + (most - least) * step / count;
      for (const [i, row] of cars.entries())
        meet(at, world(poseOf(row, at)), boxes[i]!, 'the car "' + row.car.id + '"');
    }
    // The same convex pieces are drawn and published as collision shapes.
    for (const [j, rail] of rails.entries()) {
      const box = boxes[cars.length + slabs.length + j]!;
      for (const [i, slab] of slabs.entries()) {
        const depth: number = box.depth(frame, boxes[cars.length + i]!, slab.frame);
        if (depth > worst[i]!.depth)
          worst[i] = { depth, what: 'the rail solid "' + rail.id + '"', at: null };
      }
    }
    for (const [i, { depth, what, at }] of worst.entries()) if (depth > eps)
      fail(["stops", slabs[i]!.name, "landing"], "It stands " + depth + " m in the way of " + what + (at === null ? "" : " at " + along(at) + " m"));
  }

  /** Join the neighbouring stops of each car. */
  function link(): void {
    // Stops were already published in declaration order. Only the two endpoints
    // participate in each link, irrespective of the size of the installed graph.
    const endpoints: Portal[] = [];
    const graph = { ...state, portals: endpoints };
    for (const [car, stops] of services) {
      const row = stops.flatMap((stand) => {
        const portal = portals.get(stand);
        if (!portal) return [];
        const opening = passage(stand.served.get(car)!, stand.doors);
        if (opening.width <= 0) return [];
        const point = opening.centre === stand.centre ? portal.frame.position :
          prepareCompose(portal.frame)(environmentFrame({ x: opening.centre - stand.centre, y: 0, z: 0 })).position;
        return [{ stand, portal, opening, point }];
      }).sort((a, b) => a.stand.at - b.stand.at);
      if (row.length < 2) continue;
      const fixtureId: string = cars.length === 1 && row.every(({ stand }) => stand.stop.car === undefined)
        ? owner : qualify([id, car.car.id]);
      for (let i: number = 0; i < row.length - (course.closed ? 0 : 1); ++i) {
        const from = row[i]!;
        const to = row[(i + 1) % row.length]!;
        const a = from.portal;
        const b = to.portal;
        const begin: number = along(from.stand.at);
        const end: number = along(to.stand.at);
        const bends = carrierBends(table, begin, end, from.stand.carried.position,
          body.level === true, (at, coming) => world(edgeOf(from.stand, start + at, coming)).position,
          (reason) => fail(["way"], reason));
        const points: [IAutoMovieVector3, IAutoMovieVector3, ...IAutoMovieVector3[]] =
          [from.point, bends[0] ?? to.point];
        for (let k: number = 1; k < bends.length; ++k) points.push(bends[k]!);
        if (bends.length) points.push(to.point);
        endpoints[0] = a;
        endpoints[1] = b;
        const low = from.opening.height;
        const high = to.opening.height;
        routeLink(graph, fixtureId + "/travel", a, b, [{
          kind: "carried",
          width: Math.min(from.opening.width, to.opening.width),
          height: low === null || high === null ? low ?? high : Math.min(low, high),
          availableStart: null,
          points,
          spaceId: a.spaceId,
          surfaceId: null,
        }], "both", fixtureId);
      }
    }
  }

  function build(
    key: Path,
    finish: IAutoMovieEnvironmentFinish,
    forms: readonly IModelForm[],
  ): IAutoMoviePhysicalShape[] {
    if (!forms.length) return [];
    // The path of a line starts at its own first point.
    const { scene, shapes } = environmentSolid(
      qualify(key),
      finish,
      forms,
      environmentFrame(),
    );
    builder.built(key, frame, scene, shapes, finish.material);
    return shapes;
  }
}

function couplingPathSegments(path: string): (string | number)[] {
  const out: (string | number)[] = [];
  const trimmed: string = path.replace(/^\$input\.?/, "");
  if (!trimmed) return out;
  for (const match of trimmed.matchAll(/([^.[\]]+)|\[(\d+)\]/g)) {
    if (match[1] !== undefined) out.push(match[1]);
    else if (match[2] !== undefined) out.push(Number(match[2]));
  }
  return out;
}
