import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";
import { ELEVATOR_CONSTANTS } from "./ELEVATOR_CONSTANTS";
import type { IElevatorLeafSpec } from "./IElevatorLeafSpec";
import { layoutElevatorLeaves } from "./layoutElevatorLeaves";
import { rearElevatorLeafId } from "./rearElevatorLeafId";

const ELEVATOR_BANDS = ELEVATOR_CONSTANTS.ELEVATOR_BANDS;

const ELEVATOR_BUILD = ELEVATOR_CONSTANTS.ELEVATOR_BUILD;

const ELEVATOR_COLORS = ELEVATOR_CONSTANTS.ELEVATOR_COLORS;

const ELEVATOR_REFERENCE = ELEVATOR_CONSTANTS.ELEVATOR_REFERENCE;

const ELEVATOR_UNITS = ELEVATOR_CONSTANTS.ELEVATOR_UNITS;

type Dimension = AutoMovieArchetypeElevator.Dimension | "wall" | "leaf" | "aside";

type M = IAutoMovieModelDeclaration.IExpression<string>;

type P = readonly [M, M, M];

type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;

const sum = AutoMovieArchetypeMeasure.sum;

const diff = AutoMovieArchetypeMeasure.difference;

const SHEET_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.03 });

const KEY_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

function addSlidingLeaves(
  specs: readonly IElevatorLeafSpec[],
  door: M,
  doorHeight: M,
  leafT: M,
  leafGap: M,
  aside: M,
  faceZ: M,
  into: 1 | -1,
  out: 1 | -1,
  color: string,
  framePorts: Record<string, IAutoMoviePartPort>,
  uses: Record<string, IAutoMoviePartUse>,
  joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.slide>>,
  controls: Record<string, { readonly joint: string }>,
): void {
  const stepZ: M = sum([leafT, leafGap]);
  const zDir: 1 | -1 = out;
  for (const spec of specs) {
    const id: string = out === 1 ? spec.id : rearElevatorLeafId(spec.id);
    const leafId = `${id}-leaf`;
    const leafW: M = mul([spec.width, door]);
    const leafX: M = sum([mul([spec.from + 0.5 * spec.width, door]), aside]);
    const shiftZ: M = mul([into * (spec.layer === 0 ? 0.5 : 0.5), leafT]);
    const leafZ: M = spec.layer === 0
      ? sum([faceZ, shiftZ])
      : sum([faceZ, mul([into * spec.layer, stepZ]), shiftZ]);
    const travel: M = mul([spec.travel, door]);
    framePorts[id] = { frame: place([leafX, mul([0.5, doorHeight]), leafZ], [spec.sign, 0, 0], [0, 0, zDir]), accepts: "support" };
    uses[leafId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: leafW, height: doorHeight, depth: leafT }, material: "steel", color, weight: { type: "allocated", share: 1.5 } },
        ports: { slide: { frame: place([0, 0, 0], [spec.sign, 0, 0], [0, 0, zDir]), accepts: "base" } },
        drawing: SHEET_DRAWING,
      }),
    );
    joins[id] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("car", id), AutoMovieArchetypePart.ref(leafId, "slide"), [0, travel]);
    controls[id] = { joint: id };
  }
}

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function steelLeaf(shape: Shape, color: string, share: number, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material: "steel", color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a passenger elevator car with sliding door leaves, landing call station and optional floor panel. */
export function declareElevatorPart(params: AutoMovieArchetypeElevator.IPartParams = {}, seed?: number, includeCall: boolean = true, includeLandingTrim: boolean = true, doorBand: boolean = true): IAutoMoviePartAssembly {
  const r = ELEVATOR_REFERENCE;
  const rear = params.rear ?? false;
  const colors = { ...ELEVATOR_COLORS, ...params.colors };

  const bindings: Record<string, M> = {};
  const input = (name: Dimension, value: M): M => {
    if (typeof value === "number") return value;
    bindings[name] = value;
    return { dimension: name };
  };
  const wall = input("wall", params.wall ?? ELEVATOR_BUILD.wall);
  const leafT = input("leaf", params.leaf ?? ELEVATOR_BUILD.leaf);
  const aside = input("aside", params.aside ?? 0);
  const width: M = input("width", params.width ?? r.width);
  const depth: M = input("depth", params.depth ?? r.depth);
  const returnDepth: M = input("returnDepth", params.returnDepth ?? r.returnDepth);
  const doorAuthored = params.door;
  const door: M = doorAuthored === undefined ? { dimension: "door" } : input("door", doorAuthored);
  const height: M = input("height", params.height ?? r.height);
  const doorHeight: M = input("doorHeight", params.doorHeight ?? r.doorHeight);
  const callHeight: M = input("callHeight", params.callHeight ?? r.callHeight);
  const frame: M = input("frame", params.frame ?? r.frame);
  const leafGap: M = input("leafGap", params.leafGap ?? r.leafGap);
  const stationWidth: M = input("stationWidth", params.stationWidth ?? r.stationWidth);
  const stationHeight: M = input("stationHeight", params.stationHeight ?? r.stationHeight);
  const stationDepth: M = input("stationDepth", params.stationDepth ?? r.stationDepth);
  const callButton: M = input("callButton", params.callButton ?? r.callButton);
  const callTravel: M = input("callTravel", params.callTravel ?? r.callTravel);
  const buttonGap: M = input("buttonGap", params.buttonGap ?? r.buttonGap);
  const panelPlate: M = input("panelPlate", params.panelPlate ?? r.panelPlate);
  const panelMargin: M = input("panelMargin", params.panelMargin ?? r.panelMargin);
  const mass: M = input("mass", params.mass ?? r.mass);

  const outerW: M = sum([width, mul([2, wall])]);
  const halfW: M = mul([0.5, width]);
  const halfH: M = mul([0.5, height]);
  const halfD: M = mul([0.5, depth]);
  const behind: M = mul([-1, depth]);
  const headerH: M = diff(height, doorHeight);
  const headerY: M = sum([doorHeight, mul([0.5, headerH])]);
  const landingFaceZ: M = sum([leafT, leafGap]);
  const landingFrontZ: M = sum([landingFaceZ, wall]);
  const halfDoor: M = mul([0.5, door]);

  const entranceSite = { ...AutoMovieArchetypeContact.seat({ width: door, depth: wall, frame: place([aside, 0, 0]) }), height: doorHeight };
  const insideSite = AutoMovieArchetypeContact.pad({ width, depth, frame: place([0, 0, mul([-1, halfD])], [0, 1, 0], [1, 0, 0]) });
  const sillEdgeSite = AutoMovieArchetypeContact.point({ frame: place([aside, 0, 0], [0, 0, 1], [1, 0, 0]), material: "steel" });
  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    entrance: entranceSite,
    inside: insideSite,
    sillEdge: sillEdgeSite,
    ...(rear
      ? { rearEntrance: { ...AutoMovieArchetypeContact.seat({ width: door, depth: wall, frame: place([aside, 0, behind], [0, 1, 0], [-1, 0, 0]) }), height: doorHeight } }
      : {}),
  };

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    floor: { frame: place([0, mul([-0.5, wall]), mul([-1, halfD])]), accepts: "support" },
    roof: { frame: place([0, sum([height, mul([0.5, wall])]), mul([-1, halfD])]), accepts: "support" },
    "side-left": { frame: place([sum([halfW, mul([0.5, wall])]), halfH, mul([-1, halfD])]), accepts: "support" },
    "side-right": { frame: place([mul([-1, sum([halfW, mul([0.5, wall])])]), halfH, mul([-1, halfD])]), accepts: "support" },
    header: { frame: place([aside, headerY, sum([diff(returnDepth, depth), mul([0.5, wall])])]), accepts: "support" },
    ...(includeLandingTrim ? {
      "frame-head": { frame: place([aside, sum([doorHeight, mul([0.5, frame])]), sum([landingFaceZ, mul([0.5, wall])])]), accepts: "support" },
      "landing-head": { frame: place([aside, sum([headerY, mul([0.5, frame])]), sum([landingFaceZ, mul([0.5, wall])])]), accepts: "support" },
    } : {}),
    entrance: { frame: entranceSite.frame, accepts: "support" },
    inside: { frame: insideSite.frame, accepts: "support" },
    sillEdge: { frame: sillEdgeSite.frame, accepts: "support" },
    ...(rear ? { rearEntrance: { frame: bodySites.rearEntrance.frame, accepts: "support" } } : {}),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    floor: AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: outerW, height: wall, depth }, colors.floor, 4, SHEET_DRAWING)),
    roof: AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: outerW, height: wall, depth }, colors.walls, 3, SHEET_DRAWING)),
    "side-left": AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: wall, height, depth }, colors.walls, 3, SHEET_DRAWING)),
    "side-right": AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: wall, height, depth }, colors.walls, 3, SHEET_DRAWING)),
    header: AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: door, height: headerH, depth: wall }, colors.walls, 1, SHEET_DRAWING)),
    ...(includeLandingTrim ? {
      "frame-head": AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: door, height: frame, depth: wall }, colors.doors, 0.1, SHEET_DRAWING)),
      "landing-head": AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: door, height: diff(headerH, frame), depth: wall }, colors.landing, 1, SHEET_DRAWING)),
    } : {}),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.slide>> = {
    floor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "floor"), AutoMovieArchetypePart.ref("floor", "origin")),
    roof: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "roof"), AutoMovieArchetypePart.ref("roof", "origin")),
    "side-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "side-left"), AutoMovieArchetypePart.ref("side-left", "origin")),
    "side-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "side-right"), AutoMovieArchetypePart.ref("side-right", "origin")),
    header: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "header"), AutoMovieArchetypePart.ref("header", "origin")),
    ...(includeLandingTrim ? {
      "frame-head": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "frame-head"), AutoMovieArchetypePart.ref("frame-head", "origin")),
      "landing-head": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "landing-head"), AutoMovieArchetypePart.ref("landing-head", "origin")),
    } : {}),
  };
  const controls: Record<string, { readonly joint: string }> = {};
  const returnZ: M = sum([diff(returnDepth, depth), mul([0.5, wall])]);
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const retW: M = diff(mul([0.5, diff(width, door)]), mul([sign, aside]));
    const retX: M = sum([sum([mul([sign * 0.5, door]), aside]), mul([sign * 0.5, retW])]);
    const jamb: M = sum([mul([sign * 0.5, door]), aside]);
    const landW: M = diff(sum([retW, wall]), frame);
    const landX: M = sum([sum([jamb, mul([sign, frame])]), mul([sign * 0.5, landW])]);
    framePorts[`return-${side}`] = { frame: place([retX, halfH, returnZ]), accepts: "support" };
    if (includeLandingTrim) {
      framePorts[`frame-${side}`] = { frame: place([sum([jamb, mul([sign * 0.5, frame])]), halfH, sum([landingFaceZ, mul([0.5, wall])])]), accepts: "support" };
      framePorts[`landing-${side}`] = { frame: place([landX, halfH, sum([landingFaceZ, mul([0.5, wall])])]), accepts: "support" };
    }
    uses[`return-${side}`] = AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: retW, height, depth: wall }, colors.walls, 1.5, SHEET_DRAWING));
    joins[`return-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", `return-${side}`), AutoMovieArchetypePart.ref(`return-${side}`, "origin"));
    if (includeLandingTrim) {
      uses[`frame-${side}`] = AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: frame, height, depth: wall }, colors.doors, 0.2, SHEET_DRAWING));
      uses[`landing-${side}`] = AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: landW, height, depth: wall }, colors.landing, 2, SHEET_DRAWING));
      joins[`frame-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", `frame-${side}`), AutoMovieArchetypePart.ref(`frame-${side}`, "origin"));
      joins[`landing-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", `landing-${side}`), AutoMovieArchetypePart.ref(`landing-${side}`, "origin"));
    }
  }
  if (!rear) {
    framePorts.back = { frame: place([0, halfH, diff(behind, mul([0.5, wall]))]), accepts: "support" };
    uses.back = AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: outerW, height, depth: wall }, colors.walls, 3, SHEET_DRAWING));
    joins.back = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "back"), AutoMovieArchetypePart.ref("back", "origin"));
  } else {
    const rearZ: M = diff(mul([-1, returnDepth]), mul([0.5, wall]));
    framePorts["rear-header"] = { frame: place([aside, headerY, rearZ]), accepts: "support" };
    uses["rear-header"] = AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: door, height: headerH, depth: wall }, colors.walls, 1, SHEET_DRAWING));
    joins["rear-header"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "rear-header"), AutoMovieArchetypePart.ref("rear-header", "origin"));
    addSlidingLeaves(
      layoutElevatorLeaves(params.leaves),
      door,
      doorHeight,
      leafT,
      leafGap,
      aside,
      behind,
      -1,
      -1,
      colors.doors,
      framePorts,
      uses,
      joins,
      controls,
    );
  }

  // Sliding front door leaves (layered behind the leading leaf when multiple open to one side)
  addSlidingLeaves(
    layoutElevatorLeaves(params.leaves),
    door,
    doorHeight,
    leafT,
    leafGap,
    aside,
    0,
    1,
    1,
    colors.doors,
    framePorts,
    uses,
    joins,
    controls,
  );

  const leftRetW: M = diff(mul([0.5, diff(width, door)]), aside);
  if (includeCall) {
  // Landing call station & button
  const callX: M = sum([sum([halfDoor, aside]), mul([0.5, sum([leftRetW, wall])])]);
  const holeSize: M = sum([callButton, mul([2, buttonGap])]);
  framePorts["call-station"] = { frame: place([callX, callHeight, sum([landingFrontZ, mul([0.5, stationDepth])])]), accepts: "support" };
  uses["call-station"] = AutoMovieArchetypePart.use(
    steelLeaf(
      { type: "extrusion", outer: AutoMovieArchetypeOutline.rectangle({ width: stationWidth, height: stationHeight }), holes: [AutoMovieArchetypeOutline.rectangle({ width: holeSize, height: holeSize })], depth: stationDepth },
      colors.plates, 0.08,
    ),
  );
  joins["call-station"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "call-station"), AutoMovieArchetypePart.ref("call-station", "origin"));
  const callSite = AutoMovieArchetypeContact.pad({ width: callButton, depth: callButton, frame: place([0, 0, mul([0.5, stationDepth])], [0, 0, 1], [1, 0, 0]) });
  framePorts.call = { frame: place([callX, callHeight, sum([landingFrontZ, stationDepth, callTravel])], [0, 0, -1], [1, 0, 0]), accepts: "support" };
  uses.call = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { shape: { type: "box", width: callButton, height: callButton, depth: stationDepth }, material: "steel", color: colors.buttons, weight: { type: "allocated", share: 0.02 } },
      ports: { press: { frame: place([0, 0, mul([0.5, stationDepth])], [0, 0, -1], [1, 0, 0]), accepts: "base" }, call: { frame: callSite.frame, accepts: "support" } },
      sites: { call: callSite },
      drawing: KEY_DRAWING,
    }),
  );
  joins.call = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("car", "call"), AutoMovieArchetypePart.ref("call", "press"), [0, callTravel]);
  controls.call = { joint: "call" };

  }

  // Riders' floor button panel on the inner face of the +X front return
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  if (params.panel !== undefined) {
    const p = params.panel;
    const panelX: M = sum([sum([halfDoor, aside]), mul([0.5, leftRetW])]);
    const panelZ: M = diff(diff(returnDepth, depth), mul([0.5, panelPlate]));
    const panelY: M = sum([p.lowest, mul([AutoMovieArchetypeMeasure.difference({ dimension: "{floor}" }, 1), p.pitch])]);
    const btnZ: M = diff(diff(returnDepth, depth), sum([panelPlate, p.travel]));
    const plateW: M = sum([p.button, mul([2, panelMargin])]);
    const btnHole: M = sum([p.button, mul([2, buttonGap])]);
    const btnSite = AutoMovieArchetypeContact.pad({
      width: p.button,
      depth: p.button,
      frame: place([0, 0, mul([-0.5, panelPlate])], [0, 0, -1], [1, 0, 0]),
    });
    const btnId = "floorButton{floor}";
    const plateId = "car-panel-{floor}";
    const btnKeyId = "car-key-{floor}";
    groups.push({
      count: { name: "floors", value: p.floors, least: 1, reason: "A floor panel has at least one button." },
      index: "floor",
      first: 1,
      each: {
        uses: {
          [plateId]: AutoMovieArchetypePart.use(
            steelLeaf(
              {
                type: "extrusion",
                outer: AutoMovieArchetypeOutline.rectangle({ width: plateW, height: p.pitch }),
                holes: [AutoMovieArchetypeOutline.rectangle({ width: btnHole, height: btnHole })],
                depth: panelPlate,
              },
              colors.plates,
              0.04,
            ),
          ),
          [btnKeyId]: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.leaf({
              element: { shape: { type: "box", width: p.button, height: p.button, depth: panelPlate }, material: "steel", color: colors.buttons, weight: { type: "allocated", share: 0.01 } },
              ports: { press: { frame: place([0, 0, mul([-0.5, panelPlate])], [0, 0, 1], [1, 0, 0]), accepts: "base" }, [btnId]: { frame: btnSite.frame, accepts: "support" } },
              sites: { [btnId]: btnSite },
              drawing: KEY_DRAWING,
            }),
          ),
        },
        childPorts: {
          car: {
            [`solid-${plateId}`]: { frame: place([panelX, panelY, panelZ]), accepts: "support" },
            [`mount-${btnId}`]: { frame: place([panelX, panelY, btnZ], [0, 0, 1], [1, 0, 0]), accepts: "support" },
          },
        },
        joins: {
          [plateId]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", `solid-${plateId}`), AutoMovieArchetypePart.ref(plateId, "origin")),
          [btnId]: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("car", `mount-${btnId}`), AutoMovieArchetypePart.ref(btnKeyId, "press"), [0, p.travel]),
        },
        controls: { [btnId]: { joint: btnId } },
        ports: { [btnId]: AutoMovieArchetypePart.ref(btnKeyId, btnId) },
        sites: { [btnId]: AutoMovieArchetypePart.ref(btnKeyId, btnId) },
      },
    });
  }

  uses.car = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const numeric: Record<string, number> = {};
  if (typeof wall === "number") numeric.wall = wall;
  if (typeof leafT === "number") numeric.leaf = leafT;
  if (typeof aside === "number") numeric.aside = aside;
  for (const [k, v] of Object.entries({ width, depth, returnDepth, height, doorHeight, callHeight, frame, leafGap, stationWidth, stationHeight, stationDepth, callButton, callTravel, buttonGap, panelPlate, panelMargin, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  if (typeof doorAuthored === "number") numeric.door = doorAuthored;

  const constraints = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { height: 1, doorHeight: -1 },
      minimum: 0,
      open: "minimum",
      reason: "A header closes the car over the door.",
    }),
    ...(typeof aside === "number"
      ? [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { width: 0.5, door: -0.5 },
            minimum: AutoMovieArchetypeMeasure.greatest([
              aside,
              AutoMovieArchetypeMeasure.product([-1, aside]),
            ]),
            open: "minimum",
            reason: "A front return stands on each side of the door.",
          }),
        ]
      : ([-1, 1] as const).map((sign) => AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { width: 0.5, door: -0.5, aside: sign },
          minimum: 0,
          open: "minimum",
          reason: "A front return stands on each side of the door.",
        }))),
    ...(typeof leafT === "number"
      ? [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { depth: 1, returnDepth: -1 },
            minimum: leafT,
            open: "minimum",
            reason: "The leaves slide in front of the front returns.",
          }),
        ]
      : [AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { depth: 1, returnDepth: -1, leaf: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The leaves slide in front of the front returns.",
        })]),
  ];

  return AutoMovieArchetypePart.assemble({
    base: "car",
    ...(Object.keys(bindings).length === 0 ? {} : { bindings }),
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "elevator",
      units: { ...ELEVATOR_UNITS, wall: "m", leaf: "m", aside: "m" },
      bands: doorBand ? ELEVATOR_BANDS : Object.fromEntries(Object.entries(ELEVATOR_BANDS).filter(([key]) => key !== "door")),
      ...(seed === undefined ? {} : { seed }),
      unseeded: "midpoint",
      fixed: numeric,
      constraints,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Elevator car width."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Elevator car depth."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Elevator car height."),
        door: AutoMovieArchetypeDraw.limitPositive("m", "Elevator door width."),
        doorHeight: AutoMovieArchetypeDraw.limitPositive("m", "Elevator door height."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The empty elevator car mass."),
        wall: AutoMovieArchetypeDraw.limitPositive("m", "The cab walls have positive thickness."),
        leaf: AutoMovieArchetypeDraw.limitPositive("m", "The sliding leaves have positive thickness."),
        aside: AutoMovieArchetypeDraw.limitRange<Dimension>("m", null, null, "The door can stand on either side of the cab centre."),
      },
    }),
    ...(groups.length === 0 ? {} : { groups }),
    uses,
    joins,
    controls,
    ports: {
      base: AutoMovieArchetypePart.ref("car", "base"),
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      sillEdge: AutoMovieArchetypePart.ref("car", "sillEdge"),
      ...(includeCall ? { call: AutoMovieArchetypePart.ref("call", "call") } : {}),
      ...(rear ? { rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance") } : {}),
    },
    sites: {
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      sillEdge: AutoMovieArchetypePart.ref("car", "sillEdge"),
      ...(includeCall ? { call: AutoMovieArchetypePart.ref("call", "call") } : {}),
      ...(rear ? { rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance") } : {}),
    },
    totalKg: mass,
  });
}
