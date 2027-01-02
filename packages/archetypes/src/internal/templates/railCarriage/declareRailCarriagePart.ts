import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { STANDING_BUILD } from "./STANDING_BUILD";
import { STANDING_COLORS } from "./STANDING_COLORS";
import type { E } from "./E";
import type { IRailCarriageBuild } from "./IRailCarriageBuild";
import type { IRailCarriagePartInput } from "./IRailCarriagePartInput";
import { RAIL_CARRIAGE_BANDS } from "./RAIL_CARRIAGE_BANDS";
import { RAIL_CARRIAGE_BUILD } from "./RAIL_CARRIAGE_BUILD";
import { RAIL_CARRIAGE_COLORS } from "./RAIL_CARRIAGE_COLORS";
import type { RailCarriageColored } from "./RailCarriageColored";

type Pt = readonly [E, E, E];

const PANE = 0.008;

const TUBE = 0.002;

const RAIL_DOOR_PAIRS = [
  ["rearDoor", "farDoor0"],
  ["rearDoorFollower", "farDoor0Follower"],
  ["door", "farDoor1"],
  ["doorFollower", "farDoor1Follower"],
  ["frontDoor", "farDoor2"],
  ["frontDoorFollower", "farDoor2Follower"],
] as const;

const SIDES = [["far", -1], ["platform", 1]] as const;

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);

const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);

const ratio = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);

const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);

const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);

const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const floorDiv = (n: number, d: number): number => (n - (n % d)) / d;

const ceilSteps = (span: number, pitch: number): number => {
  if (span <= pitch) return 1;
  const q = span / pitch;
  if (!(q <= 0xffff_ffff)) return q;
  const base = q - (q % 1);
  const estimate = q > base ? base + 1 : base;
  return estimate > 1 && (estimate - 1) * pitch >= span
    ? estimate - 1
    : estimate * pitch < span ? estimate + 1 : estimate;
};

/** Declare a rapid-transit rail carriage on swiveling bogie trucks with sliding paired doors and rowed seats. */
export function declareRailCarriagePart(params: IRailCarriagePartInput = {}): IAutoMoviePartAssembly {
  const build: IRailCarriageBuild = { ...RAIL_CARRIAGE_BUILD, ...params.build };
  const colors: Readonly<Record<RailCarriageColored, string>> = { ...RAIL_CARRIAGE_COLORS, ...params.colors };
  const seatHeight: E = AutoMovieArchetypeMeasure.quantity("seatHeight");
  const drawings = params.drawings;
  const { standingFittings } = params;
  const { door, window: win, wall, floor, seat, pole, overhead, threshold, coupler, truck } = build;
  const halfW = 0.5 * build.width;
  const endZ = 0.5 * build.length - coupler.length;
  const under = floor - build.floorThickness;
  const ceiling = floor + build.ceiling;
  const head = floor + door.height;
  const aisle = halfW - wall - 2 * seat.width;

  const steelM = (color = colors.body): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("steel"),
    color,
    weight: { type: "allocated" },
  });
  const glassM: AutoMovieArchetypeMatter.Matter = {
    ...AutoMovieArchetypeMatter.shared("glass"),
    color: colors.glass,
    opacity: 0.35,
    weight: { type: "allocated" },
  };
  const seatM: AutoMovieArchetypeMatter.Matter = {
    ...AutoMovieArchetypeMatter.shared("polyurethaneFoam"),
    color: colors.seats,
    weight: { type: "allocated" },
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = {
    body: {
      aisle: AutoMovieArchetypeContact.pad({ frame: idFrame([0, floor, 0]), width: 2 * aisle, depth: 2 * (endZ - build.endWall) }),
    },
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, AutoMovieArchetypeBandRoll.IInput> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = { aisle: AutoMovieArchetypePart.ref("body", "aisle") };
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];

  const ensureFrame = (owner: string) => {
    if (frames[owner] === undefined) frames[owner] = {};
    if (frameSites[owner] === undefined) frameSites[owner] = {};
  };
  const addLeaf = (
    owner: string,
    key: string,
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    matter: AutoMovieArchetypeMatter.Matter,
    frame = idFrame(),
  ): void => {
    ensureFrame(owner);
    const id = `${owner}-${key}`;
    frames[owner]![`m-${id}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `m-${id}`), AutoMovieArchetypePart.ref(id, "origin"));
  };
  const box = (owner: string, key: string, w: E, h: E, d: E, xyz: Pt, matter = steelM()) =>
    addLeaf(owner, key, { type: "box", width: w, height: h, depth: d }, matter, idFrame(xyz));

  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  const childDrawings: Record<string, NonNullable<IAutoMoviePartLeaf["drawing"]>> = {};

  // Floor, roof, couplers, end gangway walls.
  box("body", "floor", 2 * (halfW - threshold), floor - under, 2 * endZ, [0, 0.5 * (under + floor), 0], steelM("#7a7f85"));
  box("body", "roof", 2 * halfW, build.height - ceiling, 2 * endZ, [0, 0.5 * (ceiling + build.height), 0], steelM("#aeb2b6"));
  for (const [name, way] of [["front", 1], ["rear", -1]] as const) {
    box("body", `${name}Coupler`, coupler.width, coupler.height, coupler.length + coupler.shank, [0, under - 0.5 * coupler.height, way * (endZ + 0.5 * (coupler.length - coupler.shank))], steelM("#4a4f55"));
    for (const [side, sign] of SIDES) {
      box("body", `${name}Wall-${side}`, halfW - aisle, build.ceiling, build.endWall, [0.5 * sign * (halfW + aisle), floor + 0.5 * build.ceiling, way * (endZ - 0.5 * build.endWall)]);
    }
  }

  // Sides: sills, headers, glazing, paired sliding doors, grab poles, rowed seats.
  const sides = SIDES.map(([side, sign]) => {
    // Continuous sill/lintel/window intervals between doorways.
    const doorways = [...build.doorways[side]].sort((a, b) => a.station - b.station);
    const intervals: [number, number][] = [];
    let cursor = -endZ;
    for (const { station } of doorways) {
      const lo = station - door.leaf;
      const hi = station + door.leaf;
      if (lo > cursor) intervals.push([cursor, lo]);
      if (hi > cursor) cursor = hi;
    }
    if (cursor < endZ) intervals.push([cursor, endZ]);
    const windows = intervals.map(([aft, fore]) => {
      const span = fore - aft;
      if (!(win.pitch > 0 && win.pitch < Infinity)) return { aft, fore, cells: 0 };
      const cells = ceilSteps(span, win.pitch);
      return { aft, fore, cells };
    });
    return { side, sign, doorways, windows };
  });
  // Preflight both walls before emitting even the first post and pane.
  const windowCells = sides.reduce((total, { windows }) =>
    total + windows.reduce((n, { cells }) => n + cells, 0), 0);
  const maxCells = floorDiv(0xffff_ffff - Object.keys(uses).length, 2)
    - sides.reduce((n, { windows }) => n + windows.length + 1, 0);
  const oversizedRow = sides.some(({ windows }) =>
    windows.some(({ cells }) => !(cells <= 0xffff_ffff)));
  if (!oversizedRow && windowCells > maxCells) {
    groups.push({
      count: { name: "windowCells", value: windowCells, least: 1, most: maxCells, reason: "Each window needs a post and pane." },
      index: "windowCell",
    });
  }
  for (const { side, sign, doorways, windows } of sides) {
    const plate = (owner: string, key: string, [inner, outer]: readonly [E, E], [low, high]: readonly [E, E], [aft, fore]: readonly [E, E], matter = steelM()) =>
      box(owner, key, diff(outer, inner), diff(high, low), diff(fore, aft), [prod(sign, half(sum(inner, outer))), half(sum(low, high)), half(sum(aft, fore))], matter);

    plate("body", `${side}Edge`, [diff(halfW, threshold), halfW], [under, floor], [-endZ, endZ], steelM("#7a7f85"));
    plate("body", `${side}Header`, [diff(halfW, wall), halfW], [head, ceiling], [-endZ, endZ]);
    windows.forEach(({ aft, fore, cells }, gi) => {
      plate("body", `${side}Sill${gi}`, [diff(halfW, wall), halfW], [floor, sum(floor, win.sill)], [aft, fore]);
      plate("body", `${side}Lintel${gi}`, [diff(halfW, wall), halfW], [diff(head, win.lintel), head], [aft, fore]);
      if (cells === 0) return;
      if (!(cells >= 1 && cells <= 0xffff_ffff)) {
        groups.push({
          count: { name: "windowCells", value: cells, least: 1, reason: "Windows divide the wall between doorways." },
          index: "windowCell",
        });
        return;
      }
      if (oversizedRow || windowCells > maxCells) return;
      const cell: E = ratio(diff(fore, aft), cells);
      const paneH: E = diff(diff(head, win.lintel), sum(floor, win.sill));
      const paneY: E = half(sum(sum(floor, win.sill), diff(head, win.lintel)));
      for (let ci = 0; ci < cells; ci++) {
        const z0: E = sum(aft, prod(ci, cell));
        plate("body", `${side}Post${gi}_${ci}`, [diff(halfW, wall), halfW], [sum(floor, win.sill), diff(head, win.lintel)], [z0, sum(z0, win.post)]);
        const gx: E = prod(sign, diff(halfW, half(wall)));
        const paneDepth = AutoMovieArchetypeMeasure.greatest([
          0.01,
          diff(cell, win.post),
        ]);
        box("body", `${side}Pane${gi}_${ci}`, PANE, paneH, paneDepth, [gx, paneY, sum(sum(z0, win.post), half(paneDepth))], glassM);
      }
    });

    // Paired sliding door leaves with follower coupling & grab pole.
    for (const { id, station } of doorways) {
      const outer = halfW - door.inset;
      const lining = halfW - door.linerInset;
      for (const [leaf, way] of [[id, 1], [`${id}Follower`, -1]] as const) {
        const span = (from: number): readonly [number, number] =>
          way === 1 ? [station + from, station + from + door.leaf] : [station - from - door.leaf, station - from];
        plate("body", `${leaf}Liner`, [lining - door.liner, lining], [floor, floor + door.lower], span(door.leaf));
        const midX = sign * (outer - 0.5 * door.thickness);
        const mark: Pt = [midX, floor + 0.5 * door.height, station];
        const dFrame = AutoMovieArchetypeLocalFrame.facing(mark, [0, 0, way], [1, 0, 0]);
        frames.body![`${leaf}Pivot`] = AutoMovieArchetypeLocalFrame.port(dFrame, "support");
        frames[leaf] = { root: AutoMovieArchetypeLocalFrame.port(dFrame, "base"), [`${leaf}Mark`]: AutoMovieArchetypeLocalFrame.port(idFrame(mark), "both") };
        plate(leaf, "lower", [outer - door.thickness, outer], [floor, floor + door.lower], span(0), steelM("#8f969d"));
        plate(leaf, "cap", [outer - door.thickness, outer], [floor + door.height - door.cap, floor + door.height], span(0), steelM("#8f969d"));
        box(leaf, "pane", PANE, door.height - door.lower - door.cap, door.leaf, [midX, floor + 0.5 * (door.lower + door.height - door.cap), station + 0.5 * way * door.leaf], glassM);
        joins[leaf] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `${leaf}Pivot`), AutoMovieArchetypePart.ref(leaf, "root"), [0, door.leaf], way === 1 ? undefined : { drive: "follower" });
        controls[leaf] = { joint: leaf };
        pubPorts[`${leaf}Mark`] = AutoMovieArchetypePart.ref(leaf, `${leaf}Mark`);
      }
      couplings.push(AutoMovieArchetypeCoupling.follow({ id: `${id}Follows`, leader: id, follower: `${id}Follower` }, 1));
      addLeaf("body", `${id}Pole`, { type: "tube", stations: [{ y: 0, outer: 0.5 * pole.diameter, inner: 0.5 * pole.diameter - TUBE }, { y: build.ceiling, outer: 0.5 * pole.diameter, inner: 0.5 * pole.diameter - TUBE }] }, steelM("#8a8d91"), idFrame([sign * (halfW - pole.inboard), floor, station + door.leaf + pole.beyondDoor]));
    }

    // Rowed double seats along each stretch.
    build.rows.forEach(({ station, count: rows, side: only }, stretch) => {
      if (only !== undefined && only !== side) return;
      const most = only === undefined ? 715_827_882 : 1_431_655_765;
      if (!Number.isInteger(rows) || rows < 0 || rows > most) {
        if (only !== undefined || side === SIDES[0][0])
          groups.push({
            count: { name: `rows.${stretch}.count`, value: rows, least: 0, most, reason: "A seating stretch has a whole number of rows." },
            index: "row",
          });
        return;
      }
      const sx = sign * (halfW - wall - seat.width);
      const sw = 2 * seat.width;
      const baseH = diff(seatHeight, seat.pad);
      const padTop = sum(floor, seatHeight);
      const rz = sum(station, AutoMovieArchetypeMeasure.product([{ dimension: "{row}" }, seat.pitch]));
      const prefix = `body-${side}Seat${stretch}_`;
      const parts: Record<string, IAutoMoviePartUse> = {};
      const mounts: Record<string, IAutoMoviePartPort> = {};
      const connections: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
      const piece = (name: string, height: E, depth: number, y: E, z: E, matter: AutoMovieArchetypeMatter.Matter) => {
        const id = `${prefix}{row}${name}`;
        parts[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: { ...matter, shape: { type: "box", width: sw, height, depth } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }));
        mounts[`m-${id}`] = AutoMovieArchetypeLocalFrame.port(idFrame([sx, y, z]), "support");
        connections[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `m-${id}`), AutoMovieArchetypePart.ref(id, "origin"));
      };
      piece("Base", baseH, seat.depth, sum(floor, half(baseH)), sum(rz, 0.5 * seat.depth), steelM("#5b6168"));
      piece("Pad", seat.pad, seat.depth, diff(padTop, 0.5 * seat.pad), sum(rz, 0.5 * seat.depth), seatM);
      piece("Back", seat.back, seat.backThickness, sum(padTop, 0.5 * seat.back), diff(rz, 0.5 * seat.backThickness), seatM);
      groups.push({
        index: "row",
        count: { name: `rows.${stretch}.count`, value: rows, least: 0, most, reason: "A seating stretch has a whole number of rows." },
        each: { uses: parts, joins: connections, childPorts: { body: mounts } },
      });
      for (const [id, drawing] of Object.entries(drawings ?? {})) {
        if (!id.startsWith(prefix) || drawing === undefined) continue;
        const match = /^(0|[1-9][0-9]*)(Base|Pad|Back)$/.exec(id.slice(prefix.length));
        if (match && Number(match[1]) < rows) childDrawings[id] = drawing;
      }
      if (side === "far" && rows > 0 && frameSites.body!.seat === undefined) {
        frameSites.body!.seat = AutoMovieArchetypeContact.seat({ frame: idFrame([-(aisle + 0.5 * seat.width), padTop, station + seat.depth]), width: seat.width, depth: seat.depth });
        pubSites.seat = AutoMovieArchetypePart.ref("body", "seat");
      }
    });
  }

  // Bogie trucks with steel wheelsets and rolling bands.
  const relations: ReturnType<typeof AutoMovieArchetypeDraw.relation>[] = [];
  for (const [side] of SIDES) {
    const sideDoors = build.doorways[side];
    const leafParts = (id: string) => [`${id}-lower`, `${id}-cap`, `${id}-pane`];
    sideDoors.forEach(({ id }, index) => {
      for (const leaf of [id, `${id}Follower`]) {
        relations.push(AutoMovieArchetypeDraw.relation({
          type: "apart",
          things: leafParts(leaf),
          from: [
            `body-${leaf}Liner`,
            ...sideDoors.slice(index + 1).flatMap((next) => [...leafParts(next.id), ...leafParts(`${next.id}Follower`)]),
          ],
        }));
      }
    });
  }
  const bogieParts: string[][] = [];
  // A truck has two fixed leaves and a frame. Each axle adds another
  // rotating frame, shaft and two wheels to the same set of occurrence keys.
  const axleCount = (place: IRailCarriageBuild["trucks"][number]): number =>
    typeof place.axles === "number" ? place.axles : place.axles?.length ?? 2;
  const axleCapacity = floorDiv(
    0xffff_ffff - Object.keys(uses).length - Object.keys(frames).length - 3 * build.trucks.length,
    4,
  );
  const requestedAxles = build.trucks.reduce((total, place) => {
    const count = axleCount(place);
    return Number.isInteger(count) && count >= 2 && count <= axleCapacity ? total + count : total;
  }, 0);
  if (requestedAxles > axleCapacity)
    groups.push({
      count: { name: "axles", value: requestedAxles, least: 2, most: axleCapacity, reason: "Truck wheelsets share the carriage use map." },
      index: "axle",
    });
  for (const place of build.trucks) {
    const top = truck.foot + truck.height;
    const tFrame = AutoMovieArchetypeLocalFrame.facing([0, top, place.station], [0, 1, 0], [0, 0, 1]);
    frames.body![`${place.id}Pivot`] = AutoMovieArchetypeLocalFrame.port(tFrame, "support");
    frames[place.id] = { root: AutoMovieArchetypeLocalFrame.port(tFrame, "base") };
    box(place.id, "frame", truck.width, truck.height, truck.length, [0, truck.foot + 0.5 * truck.height, place.station], steelM("#4a4f55"));
    box(place.id, "bolster", truck.width, under - top, truck.bolster, [0, 0.5 * (under + top), place.station], steelM("#4a4f55"));
    joins[place.id] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${place.id}Pivot`), AutoMovieArchetypePart.ref(place.id, "root"), [-truck.swing, truck.swing]);
    controls[place.id] = { joint: place.id };

    const count = axleCount(place);
    if (!Number.isInteger(count) || count < 2 || count > axleCapacity) {
      groups.push({
        count: { name: `${place.id}.axles`, value: count, least: 2, most: axleCapacity, reason: "The truck spans at least two axles." },
        index: "axle",
      });
      continue;
    }
    if (requestedAxles > axleCapacity) continue;
    const stations = typeof place.axles === "number" ? undefined : place.axles;
    const axleWheelParts: string[][] = [];
    for (let ai = 0; ai < count; ai++) {
      const along: E = stations === undefined
        ? sum(prod(-0.5, truck.wheelbase), ratio(prod(truck.wheelbase, ai), count - 1))
        : stations[ai]!;
      const axName = ai === count - 1 ? `${place.id}FrontAxle` : ai === 0 ? `${place.id}RearAxle` : `${place.id}MiddleAxle${ai}`;
      const z: E = sum(place.station, along);
      const across = AutoMovieArchetypeLocalFrame.facing([0, truck.wheel, z], [1, 0, 0], [0, 0, 1]);
      const leftX: E = half(diff(truck.gauge, truck.tread));
      const rightX: E = prod(-0.5, sum(truck.gauge, truck.tread));
      frames[place.id]![`${axName}Pivot`] = AutoMovieArchetypeLocalFrame.port(across, "support");
      frames[axName] = {
        root: AutoMovieArchetypeLocalFrame.port(across, "base"),
        [`${axName}Mark`]: AutoMovieArchetypeLocalFrame.port(idFrame([half(truck.gauge), truck.wheel, sum(z, truck.wheel)]), "both"),
        leftTread: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([leftX, truck.wheel, z], [1, 0, 0], [0, 0, 1]), "support"),
        rightTread: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([rightX, truck.wheel, z], [1, 0, 0], [0, 0, 1]), "support"),
      };
      addLeaf(axName, "axle", { type: "tube", stations: [{ y: 0, outer: truck.axle, inner: 0 }, { y: truck.gauge, outer: truck.axle, inner: 0 }] }, steelM("#4a4f55"), AutoMovieArchetypeLocalFrame.facing([prod(-0.5, truck.gauge), truck.wheel, z], [1, 0, 0], [0, 0, 1]));
      addLeaf(axName, "wheelLeft", { type: "tube", stations: [{ y: 0, outer: truck.wheel, inner: 0 }, { y: truck.tread, outer: truck.wheel, inner: 0 }] }, steelM("#4a4f55"), AutoMovieArchetypeLocalFrame.facing([leftX, truck.wheel, z], [1, 0, 0], [0, 0, 1]));
      addLeaf(axName, "wheelRight", { type: "tube", stations: [{ y: 0, outer: truck.wheel, inner: 0 }, { y: truck.tread, outer: truck.wheel, inner: 0 }] }, steelM("#4a4f55"), AutoMovieArchetypeLocalFrame.facing([rightX, truck.wheel, z], [1, 0, 0], [0, 0, 1]));
      joins[axName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(place.id, `${axName}Pivot`), AutoMovieArchetypePart.ref(axName, "root"), "endless");
      controls[axName] = { joint: axName };
      pubPorts[`${axName}Mark`] = AutoMovieArchetypePart.ref(axName, `${axName}Mark`);
      bands[`${axName}LeftRoad`] = AutoMovieArchetypeBandRoll.of({ at: AutoMovieArchetypePart.ref(axName, "leftTread"), axis: { joint: axName }, coaxialGap: 0, coaxialAngle: 0, radius: truck.wheel, interval: [0, truck.tread], material: "steel" });
      bands[`${axName}RightRoad`] = AutoMovieArchetypeBandRoll.of({ at: AutoMovieArchetypePart.ref(axName, "rightTread"), axis: { joint: axName }, coaxialGap: 0, coaxialAngle: 0, radius: truck.wheel, interval: [0, truck.tread], material: "steel" });
      axleWheelParts.push([`${axName}-wheelLeft`, `${axName}-wheelRight`]);
    }
    axleWheelParts.forEach((wheels, index) => {
      relations.push(AutoMovieArchetypeDraw.relation({
        type: "apart",
        things: wheels,
        from: [`${place.id}-frame`, ...axleWheelParts.slice(index + 1).flat()],
      }));
    });
    bogieParts.push([`${place.id}-frame`, ...axleWheelParts.flat()]);
  }
  bogieParts.forEach((parts, index) => {
    relations.push(AutoMovieArchetypeDraw.relation({
      type: "apart",
      things: parts,
      from: ["body-floor", "body-farEdge", "body-platformEdge", ...bogieParts.slice(index + 1).flat()],
    }));
  });

  // Principal doorway, threshold, and grab rail sites.
  const principal = build.doorways.platform.find(({ id }) => id === (params.principal ?? "door"));
  if (principal !== undefined) {
    const grasp: Pt = [halfW - pole.inboard, floor + 0.5 * build.ceiling, principal.station + door.leaf + pole.beyondDoor];
    frameSites.body!.grabRail = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(grasp, [-1, 0, 0], [0, 1, 0]), length: build.ceiling, radius: 0.5 * pole.diameter });
    frameSites.body!.threshold = AutoMovieArchetypeContact.pad({ frame: idFrame([halfW - 0.5 * threshold, floor, principal.station]), width: threshold, depth: 2 * door.leaf });
    frameSites.body!.doorway = AutoMovieArchetypeContact.opening({ frame: AutoMovieArchetypeLocalFrame.facing([halfW, floor, principal.station], [0, 1, 0], [0, 0, -1]), width: 2 * door.leaf, height: door.height });
    pubSites.grabRail = AutoMovieArchetypePart.ref("body", "grabRail");
    pubSites.threshold = AutoMovieArchetypePart.ref("body", "threshold");
    pubSites.doorway = AutoMovieArchetypePart.ref("body", "doorway");
  }

  // Optional standing fittings: overhead rail, vertical stays, swinging straps and stop button.
  if (standingFittings !== undefined) {
    const fitColors = { ...STANDING_COLORS, ...standingFittings.colors };
    const fitBuild = { ...STANDING_BUILD, ...standingFittings.build };
    const { strap, button } = fitBuild;
    const railR = 0.5 * pole.diameter;
    const railStart = -0.5 * overhead.length;
    const railEnd = 0.5 * overhead.length;
    const railY = floor + overhead.height;
    const railX = aisle;
    const railM = steelM(fitColors.rail);
    const absStrapM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.straps, weight: { type: "allocated" } };
    const nylonStrapM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("nylon"), color: fitColors.straps, weight: { type: "allocated" } };
    addLeaf("body", "overheadRail", { type: "tube", stations: [{ y: 0, outer: railR, inner: railR - TUBE }, { y: railEnd - railStart, outer: railR, inner: railR - TUBE }] }, railM, AutoMovieArchetypeLocalFrame.facing([railX, railY, railStart], [0, 0, 1], [1, 0, 0]));
    frameSites.body!.overheadRail = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([railX, railY, 0.5 * (railStart + railEnd)], [0, -1, 0], [0, 0, 1]),
      length: railEnd - railStart,
      radius: railR,
    });
    pubSites.overheadRail = AutoMovieArchetypePart.ref("body", "overheadRail");

    const step: E = AutoMovieArchetypeMeasure.ratio(railEnd - railStart, standingFittings.straps);
    const count = { name: "straps", value: standingFittings.straps, least: 1, reason: "Passengers hold on to a strap." };
    groups.push({
      index: "stay",
      count,
      extra: 1,
      each: {
        uses: {
          "stay{stay}": AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.leaf({
              element: {
                ...steelM(fitColors.rail),
                shape: { type: "tube", stations: [{ y: 0, outer: railR, inner: railR - TUBE }, { y: ceiling - railY, outer: railR, inner: railR - TUBE }] },
              },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
            }),
          ),
        },
        joins: {
          "stay{stay}": AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("body", "solid-stay-{stay}"),
            AutoMovieArchetypePart.ref("stay{stay}", "origin"),
          ),
        },
        childPorts: {
          body: {
            "solid-stay-{stay}": AutoMovieArchetypeLocalFrame.port(
              idFrame([railX, railY, AutoMovieArchetypeMeasure.sum([railStart, AutoMovieArchetypeMeasure.product([{ dimension: "{stay}" }, step])])]),
              "support",
            ),
          },
        },
      },
    });
    const outer = railR + strap.collar.fit + strap.collar.wall;
    const graspY = railY - strap.drop;
    const zExpr: E = AutoMovieArchetypeMeasure.sum([railStart, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([{ dimension: "{strap}" }, 0.5]), step])]);
    const loopPt = (up: number, along: number): Pt => [railX, graspY + up, AutoMovieArchetypeMeasure.sum([zExpr, along])];
    const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });
    const pendKey = "strapPendulum{strap.number}";
    const gripKey = "strapGrip{strap.number}";
    const pivotFrame = AutoMovieArchetypeLocalFrame.facing([railX, railY, zExpr], [0, 0, 1], [1, 0, 0]);
    const bandH = strap.drop - strap.top - railR - strap.collar.fit;
    const bandY = 0.5 * (graspY + strap.top + railY - railR - strap.collar.fit);
    const collarAt = AutoMovieArchetypeLocalFrame.facing([railX, railY, AutoMovieArchetypeMeasure.difference(zExpr, 0.5 * strap.collar.length)], [0, 0, 1], [1, 0, 0]);
    const strapUses: Record<string, IAutoMoviePartUse> = {
      [pendKey]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: AutoMovieArchetypeLocalFrame.port(pivotFrame, "base"),
            origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "support"),
            collarAt: AutoMovieArchetypeLocalFrame.port(collarAt, "support"),
            bandAt: AutoMovieArchetypeLocalFrame.port(idFrame([railX, bandY, zExpr]), "support"),
            [gripKey]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([railX, graspY, zExpr], [0, 1, 0], [0, 0, 1]), "both"),
          },
          {
            [gripKey]: AutoMovieArchetypeContact.grip({
              frame: AutoMovieArchetypeLocalFrame.facing([railX, graspY, zExpr], [0, 1, 0], [0, 0, 1]),
              length: 2 * (strap.half - strap.bar),
              radius: strap.bar,
            }),
          },
        ),
      ),
      [`${pendKey}-collar`]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { ...absStrapM, shape: { type: "tube", stations: [{ y: 0, outer, inner: railR + strap.collar.fit }, { y: strap.collar.length, outer, inner: railR + strap.collar.fit }] } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }),
      ),
      [`${pendKey}-band`]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { ...nylonStrapM, shape: { type: "box", width: strap.band.width, height: bandH, depth: strap.band.depth } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }),
      ),
    };
    const strapJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
      [pendKey]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${pendKey}Mount`), AutoMovieArchetypePart.ref(pendKey, "root"), [-strap.swing, strap.swing]),
      [`${pendKey}-collar`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "collarAt"), AutoMovieArchetypePart.ref(`${pendKey}-collar`, "origin")),
      [`${pendKey}-band`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "bandAt"), AutoMovieArchetypePart.ref(`${pendKey}-band`, "origin")),
    };
    for (const [bName, from, to] of [
      ["bar", loopPt(0, -strap.half), loopPt(0, strap.half)],
      ["front", loopPt(0, strap.half), loopPt(strap.shoulder, strap.half)],
      ["rear", loopPt(0, -strap.half), loopPt(strap.shoulder, -strap.half)],
      ["frontShoulder", loopPt(strap.shoulder, strap.half), loopPt(strap.top, strap.crown)],
      ["rearShoulder", loopPt(strap.shoulder, -strap.half), loopPt(strap.top, -strap.crown)],
      ["crown", loopPt(strap.top, -strap.crown), loopPt(strap.top, strap.crown)],
    ] as const) {
      const id = `${pendKey}-${bName}`;
      strapUses[id] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { ...absStrapM, shape: { type: "strut", from: anchor(from), to: anchor(to), radius: strap.bar } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }),
      );
      strapJoins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "origin"), AutoMovieArchetypePart.ref(id, "origin"));
    }
    groups.push({
      index: "strap",
      count,
      each: {
        uses: strapUses,
        joins: strapJoins,
        childPorts: { body: { [`${pendKey}Mount`]: AutoMovieArchetypeLocalFrame.port(pivotFrame, "support") } },
        ports: { [gripKey]: AutoMovieArchetypePart.ref(pendKey, gripKey) },
        sites: { [gripKey]: AutoMovieArchetypePart.ref(pendKey, gripKey) },
        controls: { [pendKey]: { joint: pendKey } },
      },
    });

    if (principal !== undefined) {
      const poleZ = principal.station + door.leaf + pole.beyondDoor;
      const poleX = halfW - pole.inboard;
      const btnY = floor + 0.5 * build.ceiling - button.below;
      const depth = railR + button.housing.depth;
      const awayX = (dx: number): number => poleX - dx;
      const housingM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.housing, weight: { type: "allocated" } };
      const bezelM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.bezel, weight: { type: "allocated" } };
      const capM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.button, weight: { type: "allocated" } };
      box("body", "stopHousing", depth, button.housing.height, button.housing.width, [awayX(0.5 * depth), btnY, poleZ], housingM);
      addLeaf("body", "stopBezel", { type: "tube", stations: [{ y: 0, outer: button.bezel.outer, inner: button.bezel.inner }, { y: button.bezel.height, outer: button.bezel.outer, inner: button.bezel.inner }] }, bezelM, AutoMovieArchetypeLocalFrame.facing([awayX(depth), btnY, poleZ], [-1, 0, 0], [0, 1, 0]));
      const btnFrame = AutoMovieArchetypeLocalFrame.facing([awayX(depth + button.cap.face), btnY, poleZ], [1, 0, 0], [0, 1, 0]);
      frames.body!.stopButtonPivot = AutoMovieArchetypeLocalFrame.port(btnFrame, "support");
      frames.stopButton = { root: AutoMovieArchetypeLocalFrame.port(btnFrame, "base") };
      addLeaf("stopButton", "cap", { type: "tube", stations: [{ y: 0, outer: button.cap.radius, inner: 0 }, { y: button.cap.face - button.cap.back, outer: button.cap.radius, inner: 0 }] }, capM, AutoMovieArchetypeLocalFrame.facing([awayX(depth + button.cap.back), btnY, poleZ], [-1, 0, 0], [0, 1, 0]));
      frameSites.stopButton = {
        stopButtonFace: AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([awayX(depth + button.cap.face), btnY, poleZ], [-1, 0, 0], [0, 1, 0]), radius: button.cap.radius }),
      };
      joins.stopButton = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "stopButtonPivot"), AutoMovieArchetypePart.ref("stopButton", "root"), [0, button.press]);
      controls.stopButton = { joint: "stopButton" };
      pubSites.stopButtonFace = AutoMovieArchetypePart.ref("stopButton", "stopButtonFace");
    }
  }

  for (const [owner, ports] of Object.entries(frames)) {
    uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, frameSites[owner]));
  }

  for (const [id, drawing] of Object.entries(drawings ?? {}))
    if (drawing !== undefined && /^stay[0-9]+$/.test(id)) childDrawings[id] = drawing;

  const inner = AutoMovieArchetypePart.assemble({
    ...(Object.keys(childDrawings).length === 0 ? {} : { childDrawings }),
    base: "body",
    uses,
    joins,
    relations,
    ports: pubPorts,
    sites: pubSites,
    controls,
    bands,
    ...(groups.length === 0 ? {} : { groups }),
    rig: {
      couplings,
      ...(standingFittings === undefined && params.build?.doorways === undefined ? {
        symmetries: [
          AutoMovieArchetypeLocalFrame.mirrorSides({
            id: "sides",
            across: "x",
            pairs: RAIL_DOOR_PAIRS,
            opposed: build.trucks.map(({ id }) => id),
          }),
        ],
      } : {}),
    },
    totalKg: build.mass,
  });
  const isSpecimen = params.sizes === "specimen";
  const draw = AutoMovieArchetypeDraw.draw<"seatHeight" | "windowPitch">({
    family: "railCarriage",
    units: { seatHeight: "m", windowPitch: "m" },
    limits: { windowPitch: AutoMovieArchetypeDraw.limitPositive("m", "Window posts must advance along the carriage.") },
    fixed: { windowPitch: win.pitch },
    choices: {
      sizes: AutoMovieArchetypeDraw.choice<"seatHeight", "published" | "specimen">({
        value: params.sizes ?? "published",
        options: {
          published: { bands: RAIL_CARRIAGE_BANDS },
          specimen: {
            limits: {
              seatHeight: AutoMovieArchetypeDraw.limitRange<"seatHeight">("m", 0, null, "The specimen has a seatHeight.", { open: "minimum", required: true }),
            },
          },
        },
      }),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<"seatHeight">({
        terms: { seatHeight: 1 },
        minimum: seat.pad,
        reason: "A seat's pad lies on its base.",
      }),
    ],
    ...(isSpecimen ? {} : { unseeded: "midpoint" }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(inner, {
        draw,
        ...(params.seatHeight === undefined ? {} : { bindings: { seatHeight: params.seatHeight } }),
      }),
    },
    joins: {},
    ...(inner.groups === undefined ? {} : { forwardGroups: ["drawn"] }),
    ports: Object.fromEntries(Object.keys(pubPorts).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(Object.keys(pubSites).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(Object.keys(controls).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
  });
}
