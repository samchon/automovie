import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypeVendingMachine } from "../../../templates/architecture/AutoMovieArchetypeVendingMachine";
import { VENDING_MACHINE_CONSTANTS } from "./VENDING_MACHINE_CONSTANTS";

const {
  VENDING_MACHINE_UNITS,
  VENDING_MACHINE_MODELS,
  VENDING_MACHINE_BANDS,
  VENDING_MACHINE_BUILD,
  VENDING_MACHINE_COLORS,
  PACKET_COLORS,
  VENDING_MACHINE_REFERENCE_MASS,
} = VENDING_MACHINE_CONSTANTS;

type Dimension = AutoMovieArchetypeVendingMachine.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const SLOTS = ["noteSlot", "cardReader", "coinSlot"] as const;
const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const ratio = AutoMovieArchetypeMeasure.ratio;

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function rectRing(
  width: M,
  height: M,
  centre?: Readonly<{ x: M; y: M }>,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] {
  const hw: M = mul([0.5, width]);
  const hh: M = mul([0.5, height]);
  const cx: M = centre?.x ?? 0;
  const cy: M = centre?.y ?? 0;
  return [
    { x: diff(cx, hw), y: diff(cy, hh) },
    { x: sum([cx, hw]), y: diff(cy, hh) },
    { x: sum([cx, hw]), y: sum([cy, hh]) },
    { x: diff(cx, hw), y: sum([cy, hh]) },
  ];
}

function boxBetween(low: P, high: P): { readonly shape: Shape; readonly at: P } {
  return {
    shape: {
      type: "box",
      width: diff(high[0], low[0]),
      height: diff(high[1], low[1]),
      depth: diff(high[2], low[2]),
    },
    at: [
      mul([0.5, sum([low[0], high[0]])]),
      mul([0.5, sum([low[1], high[1]])]),
      mul([0.5, sum([low[2], high[2]])]),
    ],
  };
}

function boxCentered(size: readonly [M, M, M], at: P): { readonly shape: Shape; readonly at: P } {
  return {
    shape: { type: "box", width: size[0], height: size[1], depth: size[2] },
    at,
  };
}

function leaf(
  shape: Shape,
  material: string,
  color: string,
  roughness: number,
  share: M,
  drawing?: IAutoMoviePartLeaf["drawing"],
  opacity?: number,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material,
      color,
      roughness,
      ...(opacity === undefined ? {} : { opacity }),
      weight: { type: "allocated", share },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/**
 * Pure two-layer declaration of a snack vending machine about the origin: trays behind glass on
 * the `-X` side over a bin with a swinging flap, and the controls on the `+X` side.
 */
export function declareVendingMachinePart(
  params: AutoMovieArchetypeVendingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    model,
    sizes,
    build: own,
    colors: ownColors,
    packetColors: ownPackets,
    mass: statedMass,
    drawings,
    ...stated
  } = params;
  const { wall, door, controls, window: win, trays, goods, bin, flap, keypad, display, slots } = {
    ...VENDING_MACHINE_BUILD,
    ...own,
  };
  const colors = { ...VENDING_MACHINE_COLORS, ...ownColors };
  const packetPalette = ownPackets ?? PACKET_COLORS;
  const packetLeafId = (ci: number): string => (ci === 0 ? "body-packets" : `body-packets-${ci}`);
  const specimen = sizes === "specimen";

  const width: M = stated.width ?? (specimen
    ? { dimension: "width" }
    : (VENDING_MACHINE_MODELS[model ?? "Merchant 4"].width ?? 0.895));
  const height: M = stated.height ?? (specimen ? { dimension: "height" } : VENDING_MACHINE_BANDS.height!.value);
  const depth: M = stated.depth ?? (specimen ? { dimension: "depth" } : VENDING_MACHINE_BANDS.depth!.value);
  const mass: M = statedMass ?? (specimen ? { dimension: "mass" } : VENDING_MACHINE_REFERENCE_MASS);

  const levels = { name: "trays", value: trays.count, least: 0, reason: "A machine can stand without its trays." };
  const lanes = { name: "lanes", value: goods.columns, least: 0, reason: "A tray can be sold out." };

  const x: M = mul([0.5, width]);
  const front: M = mul([0.5, depth]);
  const back: M = mul([-0.5, depth]);
  const inside: M = diff(front, door);
  const start: M = diff(wall, x);
  const split: M = diff(x, controls);
  const rim: M = diff(win.margin, x);
  const bay: M = diff(width, sum([wall, controls]));
  const pane: M = diff(width, sum([win.margin, controls]));
  const paneAt: M = mul([0.5, diff(win.margin, controls)]);
  const bayAt: M = mul([0.5, diff(wall, controls)]);
  const column: M = diff(x, mul([0.5, controls]));
  const lintel: M = sum([bin.bottom, bin.height]);
  const paneTop: M = diff(height, win.margin);
  const run: M = diff(depth, sum([door, wall, trays.chute]));
  const lip: M = diff(inside, trays.chute);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controlsMap: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
    flapMount: { frame: place([paneAt, lintel, diff(front, flap.thickness)], [1, 0, 0], [0, -1, 0]), accepts: "support" },
  };
  const bodySites: Record<string, Site> = {};
  const exportedPorts: Record<string, IAutoMoviePartAssembly.IRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const exportedSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const addBodySolid = (
    name: string,
    placed: { readonly shape: Shape; readonly at: P },
    material: string,
    color: string,
    roughness: number,
    share: M,
    opacity?: number,
  ): void => {
    const id = `body-${name}`;
    bodyPorts[`solid-${name}`] = { frame: place(placed.at), accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(leaf(placed.shape, material, color, roughness, share, drawings?.[id], opacity));
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${name}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  // Carcass panels
  const carcass = (name: string, low: P, high: P, share: M = 30) =>
    addBodySolid(name, boxBetween(low, high), "steel", colors.cabinet, 0.45, share);
  carcass("left", [mul([-1, x]), 0, back], [sum([mul([-1, x]), wall]), height, inside]);
  carcass("right", [diff(x, wall), 0, back], [x, height, inside]);
  carcass("back", [sum([mul([-1, x]), wall]), 0, back], [diff(x, wall), height, sum([back, wall])]);
  carcass("bottom", [sum([mul([-1, x]), wall]), 0, sum([back, wall])], [diff(x, wall), wall, inside]);
  carcass("roof", [sum([mul([-1, x]), wall]), diff(height, wall), sum([back, wall])], [diff(x, wall), height, inside]);
  carcass("partition", [split, wall, sum([back, wall])], [sum([split, wall]), diff(height, wall), inside], 15);
  carcass("stile", [mul([-1, x]), 0, inside], [rim, height, front], 4);
  // Pierced front rails around bin opening and window opening
  carcass("frontRail0", [rim, 0, inside], [split, bin.bottom, front], 6);
  carcass("frontRail1", [rim, lintel, inside], [split, win.bottom, front], 6);
  carcass("frontRail2", [rim, paneTop, inside], [split, height, front], 6);

  // Window, display, bin panels
  addBodySolid("window", boxBetween([rim, win.bottom, inside], [split, paneTop, sum([inside, win.glass])]), "glass", colors.glass, 0.05, 12, 0.3);
  const displayThick: M = diff(door, display.recess);
  addBodySolid("display", boxCentered([display.width, display.height, displayThick], [column, display.y, sum([inside, mul([0.5, displayThick])])]), "glass", colors.display, 0.05, 0.3, 0.3);
  addBodySolid("binFloor", boxBetween([start, diff(bin.bottom, wall), diff(inside, bin.depth)], [split, bin.bottom, inside]), "steel", colors.trim, 0.45, 2);
  addBodySolid("binBack", boxBetween([start, bin.bottom, diff(inside, sum([bin.depth, wall]))], [split, win.bottom, diff(inside, bin.depth)]), "steel", colors.trim, 0.45, 2);

  // Packet template leaves (cycled across lanes via copies and enabled subgroups)
  for (let ci = 0; ci < packetPalette.length; ++ci) {
    const id = packetLeafId(ci);
    const drawing = drawings?.[id] ?? drawings?.["body-packets"];
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: goods.width, height: goods.height, depth: goods.depth },
          material: "cardboard",
          color: packetPalette[ci]!,
          roughness: 0.95,
          weight: { type: "allocated", share: 0.07 },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        ...(drawing === undefined ? {} : { drawing }),
      }),
      { copies: [] },
    );
  }

  // Body sites
  const up: M = mul([0.5, height]);
  bodySites.front = AutoMovieArchetypeContact.pad({ width, depth: height, frame: place([0, up, front], [0, 0, 1], [1, 0, 0]) });
  bodySites.side = AutoMovieArchetypeContact.pad({ width: depth, depth: height, frame: place([x, up, 0], [1, 0, 0], [0, 0, -1]) });
  bodySites.face = AutoMovieArchetypeContact.pad({
    width: display.width,
    depth: display.height,
    frame: place([column, display.y, diff(front, display.recess)], [0, 0, 1], [1, 0, 0]),
  });
  bodySites.bin = {
    ...AutoMovieArchetypeContact.pad({
      width: bay,
      depth: bin.depth,
      frame: place([bayAt, bin.bottom, diff(inside, mul([0.5, bin.depth]))], [0, 1, 0], [1, 0, 0]),
    }),
    height: diff(win.bottom, bin.bottom),
  };
  for (const slot of SLOTS) {
    bodySites[slot] = AutoMovieArchetypeContact.point({ frame: place([column, slots[slot].y, front], [0, 0, 1], [1, 0, 0]) });
  }
  for (const [k, s] of Object.entries(bodySites)) {
    bodyPorts[k] = { frame: s.frame, accepts: "support" };
    exportedPorts[k] = AutoMovieArchetypePart.ref("body", k);
    exportedSites[k] = AutoMovieArchetypePart.ref("body", k);
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  // Swinging bin flap
  const flapLeafW: M = diff(pane, mul([2, flap.gap]));
  const flapDrop: M = diff(bin.height, flap.gap);
  const flapFaceFrame = place([paneAt, diff(lintel, mul([0.5, flapDrop])), front], [0, 0, 1], [1, 0, 0]);
  const flapFaceSite = AutoMovieArchetypeContact.pad({ width: flapLeafW, depth: flapDrop, frame: flapFaceFrame });
  const flapLeafBox = boxCentered([flapLeafW, flapDrop, flap.thickness], [paneAt, diff(lintel, mul([0.5, flapDrop])), diff(front, mul([0.5, flap.thickness]))]);
  uses.flap = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      {
        root: { frame: place([paneAt, lintel, diff(front, flap.thickness)], [1, 0, 0], [0, -1, 0]), accepts: "base" },
        "solid-leaf": { frame: place(flapLeafBox.at), accepts: "support" },
        flapFace: { frame: flapFaceFrame, accepts: "support" },
      },
      { flapFace: flapFaceSite },
    ),
  );
  uses["flap-leaf"] = AutoMovieArchetypePart.use(leaf(flapLeafBox.shape, "abs", colors.trim, 0.5, 1, drawings?.["flap-leaf"]));
  joins.flap = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "flapMount"), AutoMovieArchetypePart.ref("flap", "root"), [0, flap.swing]);
  joins["flap-leaf"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("flap", "solid-leaf"), AutoMovieArchetypePart.ref("flap-leaf", "origin"));
  controlsMap.flap = { joint: "flap" };
  exportedPorts.flapFace = AutoMovieArchetypePart.ref("flap", "flapFace");
  exportedSites.flapFace = AutoMovieArchetypePart.ref("flap", "flapFace");

  // Column panel group body (with or without keypad opening + backing plate)
  const boardW: M = mul([keypad.columns, keypad.pitch]);
  const boardH: M = mul([keypad.rows, keypad.pitch]);
  const makeColumnBody = (keyed: boolean): IAutoMoviePartAssembly.IGroupBody => {
    const openings = [
      display,
      ...SLOTS.map((slot) => slots[slot]),
      ...(keyed ? [{ width: boardW, height: boardH, y: keypad.y }] : []),
    ];
    const colAt: P = [column, 0, diff(front, mul([0.5, door]))];
    const colShape: Shape = {
      type: "extrusion",
      depth: door,
      outer: rectRing(controls, height, { x: 0, y: mul([0.5, height]) }),
      holes: openings.map(({ width: ow, height: oh, y: oy }) => rectRing(ow, oh, { x: 0, y: oy })),
    };
    const colShare: M = mul([1.5, sum([1, mul([3, openings.length])])]);
    const groupUses: Record<string, IAutoMoviePartUse> = {
      "body-column": AutoMovieArchetypePart.use(leaf(colShape, "steel", colors.cabinet, 0.45, colShare)),
    };
    const childBodyPorts: Record<string, IAutoMoviePartPort> = {
      "solid-column": { frame: place(colAt), accepts: "support" },
    };
    const groupJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
      "body-column": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-column"), AutoMovieArchetypePart.ref("body-column", "origin")),
    };
    if (keyed) {
      const kThick: M = diff(door, keypad.depth);
      const kPlaced = boxCentered([boardW, boardH, kThick], [column, keypad.y, sum([inside, mul([0.5, kThick])])]);
      groupUses["body-keypad"] = AutoMovieArchetypePart.use(leaf(kPlaced.shape, "abs", colors.trim, 0.5, 0.3));
      childBodyPorts["solid-keypad"] = { frame: place(kPlaced.at), accepts: "support" };
      groupJoins["body-keypad"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-keypad"), AutoMovieArchetypePart.ref("body-keypad", "origin"));
    }
    return { uses: groupUses, childPorts: { body: childBodyPorts }, joins: groupJoins };
  };

  // Keypad keys group
  const keyName = "key{column.number}";
  const keyCapId = `${keyName}-cap`;
  const keyX: M = sum([column, mul([diff({ dimension: "{column}" }, mul([0.5, diff(keypad.columns, 1)])), keypad.pitch])]);
  const keyY: M = sum([keypad.y, mul([diff(mul([0.5, diff(keypad.rows, 1)]), { dimension: "{row}" }), keypad.pitch])]);
  const keyZ: M = diff(front, keypad.depth);
  const keyFacePos: P = [keyX, keyY, sum([keyZ, keypad.depth])];
  const keyCapBox = boxCentered([keypad.cap, keypad.cap, keypad.depth], [keyX, keyY, sum([keyZ, mul([0.5, keypad.depth])])]);
  const keyFaceSite = AutoMovieArchetypeContact.pad({ width: keypad.cap, depth: keypad.cap, frame: place(keyFacePos, [0, 0, 1], [1, 0, 0]) });
  const keyAcross = { name: "keypadColumns", value: keypad.columns, least: 1, reason: "A keypad has a key." };

  const keypadGroup: IAutoMoviePartAssembly.IGroup = {
    index: "row",
    count: { name: "keypadRows", value: keypad.rows, least: 1, reason: "A keypad has a key." },
    each: {
      groups: [
        {
          index: "column",
          count: keyAcross,
          each: {
            uses: {
              [keyName]: AutoMovieArchetypePart.use(
                AutoMovieArchetypePart.frame(
                  {
                    root: { frame: place(keyFacePos, [0, 0, -1], [0, 1, 0]), accepts: "base" },
                    "solid-cap": { frame: place(keyCapBox.at), accepts: "support" },
                    [`${keyName}Face`]: { frame: keyFaceSite.frame, accepts: "support" },
                  },
                  { [`${keyName}Face`]: keyFaceSite },
                ),
              ),
              [keyCapId]: AutoMovieArchetypePart.use(leaf(keyCapBox.shape, "abs", colors.key, 0.5, 0.003)),
            },
            childPorts: {
              body: { [`${keyName}Mount`]: { frame: place(keyFacePos, [0, 0, -1], [0, 1, 0]), accepts: "support" } },
            },
            joins: {
              [keyName]: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `${keyName}Mount`), AutoMovieArchetypePart.ref(keyName, "root"), [0, keypad.travel]),
              [keyCapId]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(keyName, "solid-cap"), AutoMovieArchetypePart.ref(keyCapId, "origin")),
            },
            controls: { [keyName]: { joint: keyName } },
            ports: { [`${keyName}Face`]: AutoMovieArchetypePart.ref(keyName, `${keyName}Face`) },
            sites: { [`${keyName}Face`]: AutoMovieArchetypePart.ref(keyName, `${keyName}Face`) },
          },
        },
      ],
    },
    atFirst: {
      groups: [{ index: "board", count: keyAcross, atFirst: makeColumnBody(true), empty: makeColumnBody(false) }],
    },
    empty: {
      ...makeColumnBody(false),
      groups: [{ index: "column", count: keyAcross }],
    },
  };

  // Trays and packets nested groups
  const trayLow: M = sum([
    win.bottom,
    mul([ratio(diff({ dimension: "{level}" }, 1), trays.count), diff(height, sum([win.bottom, wall]))]),
  ]);
  const trayTop: M = sum([trayLow, trays.thickness]);
  const trayBox = boxBetween([start, trayLow, sum([back, wall])], [split, trayTop, lip]);
  const traySiteFrame = place([bayAt, trayTop, diff(lip, mul([0.5, run]))], [0, 1, 0], [1, 0, 0]);
  const traySite = AutoMovieArchetypeContact.pad({ width: bay, depth: run, frame: traySiteFrame });
  const packetKey = "tray{level}lane{lane}";
  const packetMount = `solid-packets-${packetKey}`;
  const packetAt: P = [
    sum([start, mul([ratio(diff({ dimension: "{lane}" }, 0.5), goods.columns), bay])]),
    sum([trayTop, mul([0.5, goods.height])]),
    diff(lip, mul([0.5, goods.depth])),
  ];

  const packetBinding = (leafId: string): IAutoMoviePartAssembly.IGroupBody => ({
    copies: { [leafId]: [{ key: packetKey }] },
    childPorts: { body: { [packetMount]: { frame: place(packetAt), accepts: "support" } } },
    joins: {
      [`body-packets-${packetKey}`]: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", packetMount),
        AutoMovieArchetypePart.ref(leafId, "origin", packetKey),
      ),
    },
  });
  const laneEach: IAutoMoviePartAssembly.IGroupBody =
    packetPalette.length === 1
      ? packetBinding(packetLeafId(0))
      : {
          groups: packetPalette.map((_, ci): IAutoMoviePartAssembly.IGroup => {
            type Idx = IAutoMovieCountedGroup.Index;
            const lane0 = AutoMovieArchetypeMeasure.difference<Idx>({ dimension: "{lane}" }, 1);
            const n = packetPalette.length;
            const rem = AutoMovieArchetypeMeasure.difference<Idx>(
              lane0,
              AutoMovieArchetypeMeasure.product<Idx>([
                n,
                AutoMovieArchetypeMeasure.floor<Idx>(AutoMovieArchetypeMeasure.ratio<Idx>(lane0, n)),
              ]),
            );
            return {
              count: { name: `packetColor${ci}`, value: 1, least: 0, reason: "Selects this lane's packet color." },
              index: `c${ci}`,
              enabled: AutoMovieArchetypeMeasure.product<Idx>([
                AutoMovieArchetypeMeasure.gt<Idx>(rem, ci - 0.5),
                AutoMovieArchetypeMeasure.gt<Idx>(ci + 0.5, rem),
              ]),
              each: packetBinding(packetLeafId(ci)),
            };
          }),
        };

  const traysGroup: IAutoMoviePartAssembly.IGroup = {
    count: levels,
    index: "level",
    first: 1,
    empty: { groups: [{ count: lanes, index: "lane" }] },
    each: {
      uses: {
        "body-tray{level}": AutoMovieArchetypePart.use(leaf(trayBox.shape, "steel", colors.tray, 0.45, 6)),
      },
      childPorts: {
        body: {
          "solid-tray{level}": { frame: place(trayBox.at), accepts: "support" },
          "tray{level}": { frame: traySiteFrame, accepts: "support" },
        },
      },
      childSites: {
        body: { "tray{level}": traySite },
      },
      joins: {
        "body-tray{level}": AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("body", "solid-tray{level}"),
          AutoMovieArchetypePart.ref("body-tray{level}", "origin"),
        ),
      },
      ports: { "tray{level}": AutoMovieArchetypePart.ref("body", "tray{level}") },
      sites: { "tray{level}": AutoMovieArchetypePart.ref("body", "tray{level}") },
      groups: [
        {
          count: lanes,
          index: "lane",
          first: 1,
          each: laneEach,
        },
      ],
    },
  };

  const childDrawings = drawings === undefined ? undefined : Object.fromEntries(
    Object.entries(drawings).flatMap(([k, d]) => (d === undefined || Object.hasOwn(uses, k) ? [] : [[k, d] as const])),
  );

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, depth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "vendingMachine",
      units: VENDING_MACHINE_UNITS,
      ...(specimen ? {} : { bands: VENDING_MACHINE_BANDS }),
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Vending machine width.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        height: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Vending machine height.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        depth: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Vending machine depth.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        mass: AutoMovieArchetypeDraw.limitRange<Dimension>("kg", 0, null, "Vending machine mass.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
      },
    }),
    groups: [keypadGroup, traysGroup],
    ...(childDrawings === undefined ? {} : { childDrawings }),
    uses,
    joins,
    ports: exportedPorts,
    sites: exportedSites,
    controls: controlsMap,
    totalKg: mass,
  });
}
