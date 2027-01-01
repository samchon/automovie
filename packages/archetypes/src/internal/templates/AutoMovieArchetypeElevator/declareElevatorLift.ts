import type {
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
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
import { elevatorComponents } from "./elevatorComponents";
import { layoutElevatorLeaves } from "./layoutElevatorLeaves";
import { mirrorElevatorLeaves } from "./mirrorElevatorLeaves";
import { rearElevatorLeafId } from "./rearElevatorLeafId";

const { ELEVATOR_BANDS, ELEVATOR_BUILD, ELEVATOR_COLORS, ELEVATOR_REFERENCE, ELEVATOR_UNITS } = ELEVATOR_CONSTANTS;

type Dimension = AutoMovieArchetypeElevator.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const SHEET_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.03 });
const KEY_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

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

function declareLandingDoors(
  params: Omit<AutoMovieArchetypeElevator.IPartParams, "id" | "detail">,
  layout: readonly AutoMovieArchetypeElevator.ILeaf[] | undefined = params.leaves,
  drawOverride?: IAutoMovieModelDraw,
): IAutoMoviePartAssembly {
  const r = ELEVATOR_REFERENCE;
  const wall: M = params.wall ?? ELEVATOR_BUILD.wall;
  const leafT: M = params.leaf ?? ELEVATOR_BUILD.leaf;
  const leafGap: M = params.leafGap ?? r.leafGap;
  const door: M = params.door ?? { dimension: "door" };
  const doorHeight: M = params.doorHeight ?? r.doorHeight;
  const frame: M = params.frame ?? r.frame;
  const mass: M = params.mass ?? r.mass;
  const colors = { ...ELEVATOR_COLORS, ...params.colors };
  const halfDoor: M = mul([0.5, door]);
  const headW: M = sum([door, mul([2, frame])]);
  const entranceSite = AutoMovieArchetypeContact.opening({
    width: door,
    height: doorHeight,
    depth: wall,
    frame: place([0, 0, 0]),
  });
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    entrance: { frame: entranceSite.frame, accepts: "support" },
    head: { frame: place([0, sum([doorHeight, mul([0.5, frame])]), 0]), accepts: "support" },
    "jamb-left": { frame: place([sum([halfDoor, mul([0.5, frame])]), mul([0.5, doorHeight]), 0]), accepts: "support" },
    "jamb-right": { frame: place([mul([-1, sum([halfDoor, mul([0.5, frame])])]), mul([0.5, doorHeight]), 0]), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    head: AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: headW, height: frame, depth: wall }, colors.doors, 1, SHEET_DRAWING)),
    "jamb-left": AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: frame, height: doorHeight, depth: wall }, colors.doors, 0.5, SHEET_DRAWING)),
    "jamb-right": AutoMovieArchetypePart.use(steelLeaf({ type: "box", width: frame, height: doorHeight, depth: wall }, colors.doors, 0.5, SHEET_DRAWING)),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.slide>> = {
    head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "head"), AutoMovieArchetypePart.ref("head", "origin")),
    "jamb-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "jamb-left"), AutoMovieArchetypePart.ref("jamb-left", "origin")),
    "jamb-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "jamb-right"), AutoMovieArchetypePart.ref("jamb-right", "origin")),
  };
  const controls: Record<string, { readonly joint: string }> = {};
  const faceZ: M = mul([-0.5, wall]);
  const stepZ: M = sum([leafT, leafGap]);
  const shiftZ: M = mul([-0.5, leafT]);
  for (const spec of layoutElevatorLeaves(layout)) {
    const id = spec.id;
    const leafId = `${id}-leaf`;
    const leafW: M = mul([spec.width, door]);
    const leafX: M = mul([spec.from + 0.5 * spec.width, door]);
    const leafZ: M = spec.layer === 0
      ? sum([faceZ, shiftZ])
      : sum([faceZ, mul([-1 * spec.layer, stepZ]), shiftZ]);
    const travel: M = mul([spec.travel, door]);
    framePorts[id] = { frame: place([leafX, mul([0.5, doorHeight]), leafZ], [spec.sign, 0, 0], [0, 0, 1]), accepts: "support" };
    uses[leafId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: leafW, height: doorHeight, depth: leafT }, material: "steel", color: colors.doors, weight: { type: "allocated", share: 1.5 } },
        ports: { slide: { frame: place([0, 0, 0], [spec.sign, 0, 0], [0, 0, 1]), accepts: "base" } },
        drawing: SHEET_DRAWING,
      }),
    );
    joins[id] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", id), AutoMovieArchetypePart.ref(leafId, "slide"), [0, travel]);
    controls[id] = { joint: id };
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { entrance: entranceSite }));
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ door, doorHeight, frame, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: drawOverride ?? AutoMovieArchetypeDraw.draw<Dimension>({
      family: "elevator",
      units: ELEVATOR_UNITS,
      bands: ELEVATOR_BANDS,
      unseeded: "midpoint",
      fixed: numeric,
      limits: {
        door: AutoMovieArchetypeDraw.limitPositive("m", "Elevator landing door width."),
        doorHeight: AutoMovieArchetypeDraw.limitPositive("m", "Elevator landing door height."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Elevator landing door mass."),
      },
    }),
    uses,
    joins,
    controls,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      mount: AutoMovieArchetypePart.ref("frame", "base"),
      entrance: AutoMovieArchetypePart.ref("frame", "entrance"),
    },
    sites: {
      entrance: AutoMovieArchetypePart.ref("frame", "entrance"),
    },
    totalKg: mass,
  });
}

function declareCallPlate(
  params: Omit<AutoMovieArchetypeElevator.IPartParams, "id" | "detail">,
  drawOverride?: IAutoMovieModelDraw,
): IAutoMoviePartAssembly {
  const r = ELEVATOR_REFERENCE;
  const stationWidth: M = params.stationWidth ?? r.stationWidth;
  const stationHeight: M = params.stationHeight ?? r.stationHeight;
  const stationDepth: M = params.stationDepth ?? r.stationDepth;
  const callButton: M = params.callButton ?? r.callButton;
  const callTravel: M = params.callTravel ?? r.callTravel;
  const buttonGap: M = params.buttonGap ?? r.buttonGap;
  const colors = { ...ELEVATOR_COLORS, ...params.colors };
  const holeSize: M = sum([callButton, mul([2, buttonGap])]);
  const callSite = AutoMovieArchetypeContact.pad({
    width: callButton,
    depth: callButton,
    frame: place([0, 0, mul([0.5, stationDepth])], [0, 0, 1], [1, 0, 0]),
  });
  return AutoMovieArchetypePart.assemble({
    draw: drawOverride ?? AutoMovieArchetypeDraw.draw<Dimension>({
      family: "elevator",
      units: ELEVATOR_UNITS,
      bands: ELEVATOR_BANDS,
      unseeded: "midpoint",
      fixed: { callHeight: r.callHeight },
    }),
    base: "plate",
    uses: {
      plate: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: place([0, 0, 0]), accepts: "both" },
          station: { frame: place([0, 0, mul([0.5, stationDepth])]), accepts: "support" },
          call: { frame: place([0, 0, sum([stationDepth, callTravel])], [0, 0, -1], [1, 0, 0]), accepts: "support" },
        }),
      ),
      station: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: {
              type: "extrusion",
              outer: AutoMovieArchetypeOutline.rectangle({ width: stationWidth, height: stationHeight }),
              holes: [AutoMovieArchetypeOutline.rectangle({ width: holeSize, height: holeSize })],
              depth: stationDepth,
            },
            material: "steel",
            color: colors.plates,
            weight: { type: "density", kgPerM3: 7850 },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: SHEET_DRAWING,
        }),
      ),
      call: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: callButton, height: callButton, depth: stationDepth }, material: "steel", color: colors.buttons, weight: { type: "density", kgPerM3: 7850 } },
          ports: { press: { frame: place([0, 0, mul([0.5, stationDepth])], [0, 0, -1], [1, 0, 0]), accepts: "base" }, call: { frame: callSite.frame, accepts: "support" } },
          sites: { call: callSite },
          drawing: KEY_DRAWING,
        }),
      ),
    },
    joins: {
      station: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plate", "station"), AutoMovieArchetypePart.ref("station", "origin")),
      call: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("plate", "call"), AutoMovieArchetypePart.ref("call", "press"), [0, callTravel]),
    },
    controls: { call: { joint: "call" } },
    ports: {
      base: AutoMovieArchetypePart.ref("plate", "base"),
      mount: AutoMovieArchetypePart.ref("plate", "base"),
      call: AutoMovieArchetypePart.ref("call", "call"),
    },
    sites: {
      call: AutoMovieArchetypePart.ref("call", "call"),
    },
  });
}

/** Private composition of one lift's car, paired front/rear landing doors and call plate. */
export function declareElevatorLift(
  params: Omit<AutoMovieArchetypeElevator.IPartParams, "id" | "detail"> = {},
  seed?: number,
): AutoMovieArchetypeElevator.ILift {
  const car = AutoMovieArchetypePart.assemble({
    ...elevatorComponents(params, "car", seed),
    ports: {
      base: AutoMovieArchetypePart.ref("car", "base"),
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      sillEdge: AutoMovieArchetypePart.ref("car", "sillEdge"),
      ...(params.rear ? { rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance") } : {}),
    },
    sites: {
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      sillEdge: AutoMovieArchetypePart.ref("car", "sillEdge"),
      ...(params.rear ? { rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance") } : {}),
    },
  });
  // Reuse the cab's enclosing bindings. Each fitting reads its local draw dimensions.
  const sharedDraw = car.draw;
  const measured = { ...params };
  for (const name of Object.keys(car.bindings ?? {}) as (Dimension | "wall" | "leaf" | "aside")[])
    measured[name] = { dimension: name };
  const fitting = (part: IAutoMoviePartAssembly): IAutoMoviePartAssembly =>
    car.bindings === undefined ? part : { ...part, bindings: car.bindings };
  const frontLeafIds = layoutElevatorLeaves(params.leaves).map(({ id }) => id);
  const behind = mirrorElevatorLeaves(params.leaves);
  const frontDoors: IAutoMovieEnvironmentOpeningFillModel = {
    type: "model",
    model: AutoMovieArchetypePart.use(fitting(declareLandingDoors(measured, params.leaves, sharedDraw))),
    aperture: "entrance",
    joints: frontLeafIds,
  };
  const rearDoors: IAutoMovieEnvironmentOpeningFillModel = {
    type: "model",
    model: AutoMovieArchetypePart.use(fitting(declareLandingDoors(measured, behind, sharedDraw))),
    aperture: "entrance",
    // Seen from the other side of the doorway, the leaves stand in reversed order.
    joints: layoutElevatorLeaves(behind).map(({ id }) => id).reverse(),
  };
  return {
    car,
    entrances: {
      front: { site: "entrance", joints: frontLeafIds, doors: frontDoors },
      ...(params.rear === true
        ? {
            rear: {
              site: "rearEntrance" as const,
              joints: frontLeafIds.map(rearElevatorLeafId),
              doors: rearDoors,
            },
          }
        : {}),
    },
    call: {
      model: AutoMovieArchetypePart.use(fitting(declareCallPlate(measured, sharedDraw))),
      site: "call",
      y: { dimension: "callHeight" },
    },
  };
}
