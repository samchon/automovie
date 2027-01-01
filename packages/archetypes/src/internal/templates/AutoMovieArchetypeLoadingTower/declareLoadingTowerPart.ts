import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartFixed,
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeLoadingTower } from "../../../templates/architecture/AutoMovieArchetypeLoadingTower";
import { LOADING_TOWER_CONSTANTS } from "./LOADING_TOWER_CONSTANTS";
const { LOADING_TOWER_COLORS, LOADING_TOWER_REFERENCE, LOADING_TOWER_UNITS } = LOADING_TOWER_CONSTANTS;

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const TREAD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const WHEEL_DRAWING = AutoMovieArchetypeFinish.ribbed({
  count: 24,
  pitch: [[0, 0], [0.5, 1], [1, 0]],
  stations: [[0, 0.94, 0.94], [0.15, 0.96, 1], [0.85, 0.96, 1], [1, 0.94, 0.94]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function woodBox(width: M, height: M, depth: M, color: string, share: number, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width, height, depth }, material: "wood", color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a wheeled timber loading tower with boarding slab, platform, gangway and four rolling wheels. */
export function declareLoadingTowerPart(params: AutoMovieArchetypeLoadingTower.IPartParams = {}): IAutoMoviePartAssembly {
  const r = LOADING_TOWER_REFERENCE;
  const colors = { ...LOADING_TOWER_COLORS, ...params.colors };

  const width: M = params.width ?? r.width;
  const depth: M = params.depth ?? r.depth;
  const platformHeight: M = params.platformHeight ?? r.platformHeight;
  const gangwayDepth: M = params.gangwayDepth ?? r.gangwayDepth;
  const boardingHeight: M = params.boardingHeight ?? r.boardingHeight;
  const boardingDepth: M = params.boardingDepth ?? r.boardingDepth;
  const thickness: M = params.thickness ?? r.thickness;
  const doorWidth: M = params.doorWidth ?? r.doorWidth;
  const doorHeight: M = params.doorHeight ?? r.doorHeight;
  const parapetHeight: M = params.parapetHeight ?? r.parapetHeight;
  const wheelRadius: M = params.wheelRadius ?? r.wheelRadius;
  const wheelWidth: M = params.wheelWidth ?? r.wheelWidth;
  const wheelbase: M = params.wheelbase ?? mul([0.5, depth]);
  const hubRadius: M = params.hubRadius ?? mul([0.24, wheelRadius]);
  const hubReach: M = params.hubReach ?? mul([0.3, wheelWidth]);
  const mass: M = params.mass ?? r.mass;

  const halfW: M = mul([0.5, width]);
  const halfT: M = mul([0.5, thickness]);
  const rear: M = mul([-0.5, depth]);
  const front: M = mul([0.5, depth]);
  const inside: M = diff(width, mul([2, thickness]));
  const jamb: M = mul([0.5, diff(width, doorWidth)]);
  const lower: M = diff(platformHeight, boardingHeight);
  const wheelHalf: M = mul([0.5, wheelWidth]);

  const sitesMap = {
    boarding: AutoMovieArchetypeContact.pad({ width: doorWidth, depth: boardingDepth, frame: place([0, boardingHeight, diff(rear, mul([0.5, boardingDepth]))], [0, 1, 0], [1, 0, 0]) }),
    platform: AutoMovieArchetypeContact.pad({ width: inside, depth, frame: place([0, platformHeight, 0], [0, 1, 0], [1, 0, 0]) }),
    gangway: AutoMovieArchetypeContact.pad({ width: doorWidth, depth: gangwayDepth, frame: place([0, platformHeight, sum([front, mul([0.5, gangwayDepth])])], [0, 1, 0], [1, 0, 0]) }),
    door: AutoMovieArchetypeContact.opening({ width: doorWidth, height: doorHeight, depth: thickness, frame: place([0, platformHeight, front]) }),
  };

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    boarding: { frame: place([0, diff(boardingHeight, halfT), diff(rear, mul([0.5, boardingDepth]))]), accepts: "support" },
    platform: { frame: place([0, diff(platformHeight, halfT), 0]), accepts: "support" },
    gangway: { frame: place([0, diff(platformHeight, halfT), sum([front, mul([0.5, gangwayDepth])])]), accepts: "support" },
    "lower-floor": { frame: place([0, diff(boardingHeight, halfT), 0]), accepts: "support" },
    "front-panel": { frame: place([0, sum([boardingHeight, mul([0.5, lower])]), diff(front, halfT)]), accepts: "support" },
    "door-lintel": { frame: place([0, sum([platformHeight, doorHeight, halfT]), diff(front, halfT)]), accepts: "support" },
    boardingSite: { frame: sitesMap.boarding.frame, accepts: "support" },
    platformSite: { frame: sitesMap.platform.frame, accepts: "support" },
    gangwaySite: { frame: sitesMap.gangway.frame, accepts: "support" },
    doorSite: { frame: sitesMap.door.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    boarding: AutoMovieArchetypePart.use(woodBox(doorWidth, thickness, boardingDepth, colors.floor, 1.5)),
    platform: AutoMovieArchetypePart.use(woodBox(inside, thickness, depth, colors.floor, 3, TREAD_DRAWING)),
    gangway: AutoMovieArchetypePart.use(woodBox(doorWidth, thickness, gangwayDepth, colors.floor, 1.5, TREAD_DRAWING)),
    "lower-floor": AutoMovieArchetypePart.use(woodBox(inside, thickness, depth, colors.floor, 3, TREAD_DRAWING)),
    "front-panel": AutoMovieArchetypePart.use(woodBox(width, lower, thickness, colors.timber, 2.5)),
    "door-lintel": AutoMovieArchetypePart.use(woodBox(doorWidth, thickness, thickness, colors.trim, 0.6)),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    boarding: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "boarding"), AutoMovieArchetypePart.ref("boarding", "origin")),
    platform: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "platform"), AutoMovieArchetypePart.ref("platform", "origin")),
    gangway: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "gangway"), AutoMovieArchetypePart.ref("gangway", "origin")),
    "lower-floor": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "lower-floor"), AutoMovieArchetypePart.ref("lower-floor", "origin")),
    "front-panel": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "front-panel"), AutoMovieArchetypePart.ref("front-panel", "origin")),
    "door-lintel": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "door-lintel"), AutoMovieArchetypePart.ref("door-lintel", "origin")),
  };
  const bands: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>> = {};
  const controls: Record<string, { readonly joint: string }> = {};

  for (const [side, out] of [["left", -1], ["right", 1]] as const) {
    const wallX: M = mul([out, diff(halfW, halfT)]);
    const jambX: M = mul([out, diff(halfW, mul([0.5, jamb]))]);
    const frontJambH: M = sum([doorHeight, thickness]);
    const parts: readonly [string, P, IAutoMoviePartLeaf][] = [
      [`lower-side-${side}`, [wallX, sum([boardingHeight, mul([0.5, lower])]), 0], woodBox(thickness, lower, depth, colors.timber, 2.5)],
      [`rear-jamb-${side}`, [jambX, sum([boardingHeight, mul([0.5, lower])]), sum([rear, halfT])], woodBox(jamb, lower, thickness, colors.trim, 1, TREAD_DRAWING)],
      [`front-jamb-${side}`, [jambX, sum([platformHeight, mul([0.5, frontJambH])]), diff(front, halfT)], woodBox(jamb, frontJambH, thickness, colors.timber, 1, TREAD_DRAWING)],
      [`upper-side-${side}`, [wallX, sum([platformHeight, mul([0.5, parapetHeight])]), 0], woodBox(thickness, parapetHeight, depth, colors.timber, 1.5)],
    ];
    for (const [id, at, leaf] of parts) {
      framePorts[id] = { frame: place(at), accepts: "support" };
      uses[id] = AutoMovieArchetypePart.use(leaf);
      joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", id), AutoMovieArchetypePart.ref(id, "origin"));
    }
    for (const [end, zSign] of [["rear", -1], ["front", 1]] as const) {
      const z: M = mul([zSign * 0.5, wheelbase]);
      const wheelCenterX: M = mul([out, sum([halfW, wheelHalf])]);
      const jointId = `${side}-${end}-wheel`;
      const wheelAssembly = AutoMovieArchetypePart.assemble({
        base: "mount",
        uses: {
          mount: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame({
              axle: { frame: place([0, 0, 0], [1, 0, 0], [0, 1, 0]), accepts: "base" },
              hub: { frame: place([mul([out, sum([wheelHalf, mul([0.5, hubReach])])]), 0, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
            }),
          ),
          wheel: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.leaf({
              element: { shape: { type: "cylinder", radius: wheelRadius, height: wheelWidth }, material: "wood", color: colors.trim, weight: { type: "allocated", share: 1.2 } },
              ports: { origin: { frame: place([0, 0, 0], [1, 0, 0], [0, 1, 0]), accepts: "base" } },
              drawing: WHEEL_DRAWING,
            }),
          ),
          hub: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.leaf({
              element: { shape: { type: "cylinder", radius: hubRadius, height: hubReach }, material: "steel", color: colors.hub, weight: { type: "allocated", share: 0.3 } },
              ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
            }),
          ),
        },
        joins: {
          wheel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "axle"), AutoMovieArchetypePart.ref("wheel", "origin")),
          hub: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "hub"), AutoMovieArchetypePart.ref("hub", "origin")),
        },
        ports: { axle: AutoMovieArchetypePart.ref("mount", "axle") },
      });
      framePorts[jointId] = { frame: place([wheelCenterX, wheelRadius, z], [1, 0, 0], [0, 1, 0]), accepts: "support" };
      uses[jointId] = AutoMovieArchetypePart.use(wheelAssembly);
      joins[jointId] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("tower", jointId), AutoMovieArchetypePart.ref(jointId, "axle"), "endless");
      controls[jointId] = { joint: jointId };
      bands[jointId] = AutoMovieArchetypeBandRoll.of({
        at: AutoMovieArchetypePart.ref(jointId, "axle"),
        axis: { joint: jointId },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheelRadius,
        interval: [mul([-1, wheelHalf]), wheelHalf],
        material: "wood",
      });
    }
  }
  uses.tower = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sitesMap));

  const numeric: Record<string, number> = {};
  const bindings: Record<string, M> = {};
  for (const [k, v] of Object.entries({ width, depth, platformHeight, gangwayDepth, boardingHeight, boardingDepth, thickness, doorWidth, doorHeight, parapetHeight, wheelRadius, wheelWidth, wheelbase, hubRadius, hubReach, mass })) {
    if (typeof v === "number") numeric[k] = v;
    else if (v !== undefined) bindings[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { wheelRadius: 1, hubRadius: -1 }, minimum: 0, reason: "The hub is no wider than its wheel." },
    { terms: { width: 1, thickness: -2, doorWidth: -1 }, minimum: 0, reason: "The doorway opens between the side walls." },
    { terms: { platformHeight: 1, boardingHeight: -1, thickness: -1 }, minimum: 0, reason: "The platform lies over the boarding floor." },
    { terms: { boardingHeight: 1, thickness: -1 }, minimum: 0, reason: "The boarding floor lies above the ground." },
    { terms: { wheelbase: 1, wheelRadius: -2 }, minimum: 0, reason: "The wheels of one side stand apart." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "tower",
    bindings,
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "loading tower",
      units: LOADING_TOWER_UNITS,
      fixed: numeric,
      constraints,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Tower shell width."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Tower shell depth."),
        platformHeight: AutoMovieArchetypeDraw.limitPositive("m", "Upper platform height."),
        gangwayDepth: AutoMovieArchetypeDraw.limitPositive("m", "Gangway length."),
        boardingHeight: AutoMovieArchetypeDraw.limitPositive("m", "Lower boarding height."),
        boardingDepth: AutoMovieArchetypeDraw.limitPositive("m", "Boarding slab depth."),
        thickness: AutoMovieArchetypeDraw.limitPositive("m", "Timber board thickness."),
        doorWidth: AutoMovieArchetypeDraw.limitPositive("m", "Front doorway width."),
        doorHeight: AutoMovieArchetypeDraw.limitPositive("m", "Front doorway height."),
        parapetHeight: AutoMovieArchetypeDraw.limitPositive("m", "Upper side parapet height."),
        wheelRadius: AutoMovieArchetypeDraw.limitPositive("m", "Wheel radius."),
        wheelWidth: AutoMovieArchetypeDraw.limitPositive("m", "Wheel tread width."),
        wheelbase: AutoMovieArchetypeDraw.limitPositive("m", "Axle spacing."),
        hubRadius: AutoMovieArchetypeDraw.limitPositive("m", "Wheel hub radius."),
        hubReach: AutoMovieArchetypeDraw.limitPositive("m", "Wheel hub projection."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Loading tower mass."),
      },
    }),
    uses,
    joins,
    bands,
    controls,
    ports: {
      base: AutoMovieArchetypePart.ref("tower", "base"),
      boarding: AutoMovieArchetypePart.ref("tower", "boardingSite"),
      platform: AutoMovieArchetypePart.ref("tower", "platformSite"),
      gangway: AutoMovieArchetypePart.ref("tower", "gangwaySite"),
      door: AutoMovieArchetypePart.ref("tower", "doorSite"),
    },
    sites: {
      boarding: AutoMovieArchetypePart.ref("tower", "boarding"),
      platform: AutoMovieArchetypePart.ref("tower", "platform"),
      gangway: AutoMovieArchetypePart.ref("tower", "gangway"),
      door: AutoMovieArchetypePart.ref("tower", "door"),
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["left-front-wheel", "right-front-wheel"], ["left-rear-wheel", "right-rear-wheel"]],
        }),
      ],
    },
    totalKg: mass,
  });
}
