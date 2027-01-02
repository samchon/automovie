import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeRetailCheckout } from "../../../templates/furniture/AutoMovieArchetypeRetailCheckout";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const BELT_RIB = { pitch: 0.1, height: 0.001 } as const;
const MOST_COPIES = 0xffff_ffff;

/** Declare a handheld barcode scanner, or a checkout counter with a running belt. */
export function declareRetailCheckoutPart(
  params: AutoMovieArchetypeRetailCheckout.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "checkoutCounter", slats, mass, drawings, ...stated } = params;
  if (kind === "barcodeScanner") {
    return declareScanner(stated, mass ?? 0.16, drawings);
  }
  return declareCounter(stated, slats, mass ?? 85, drawings);
}

function declareScanner(
  stated: Omit<AutoMovieArchetypeRetailCheckout.IPartParams, "kind" | "slats" | "mass" | "drawings">,
  mass: number,
  drawings: AutoMovieArchetypeRetailCheckout.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const headWidth: Measure = stated.headWidth ?? 0.066;
  const headBackWidth: Measure | undefined = stated.headBackWidth;
  const headChamfer: Measure | undefined = stated.headChamfer;
  const headHeight: Measure = stated.headHeight ?? 0.05;
  const headDepth: Measure = stated.headDepth ?? 0.1;
  const handleLength: Measure = stated.handleLength ?? 0.11;
  const handleWidth: Measure = stated.handleWidth ?? 0.034;
  const handleDepth: Measure = stated.handleDepth ?? 0.042;
  const handleLean: Measure = stated.handleLean ?? 0.02;
  const footHeight: Measure = stated.footHeight ?? 0.015;
  const footDiameter: Measure = stated.footDiameter ?? 0.045;
  const triggerWidth: Measure = stated.triggerWidth ?? 0.018;
  const triggerHeight: Measure = stated.triggerHeight ?? 0.03;
  const triggerDepth: Measure = stated.triggerDepth ?? 0.012;
  const triggerTravel: Measure = stated.triggerTravel ?? 0.004;
  const windowWidth: Measure = stated.windowWidth ?? 0.048;
  const windowHeight: Measure = stated.windowHeight ?? 0.032;
  const windowThickness: Measure = stated.windowThickness ?? 0.002;

  const halfDepth: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDepth]);
  const slope: Measure = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(handleLean, handleLength));
  const fall: Measure = AutoMovieArchetypeMeasure.product([halfDepth, AutoMovieArchetypeMeasure.sin(slope)]);
  const offset: Measure = AutoMovieArchetypeMeasure.product([halfDepth, AutoMovieArchetypeMeasure.cos(slope)]);
  const neck = AutoMovieArchetypeMeasure.sum([footHeight, handleLength]);
  const lean = AutoMovieArchetypeMeasure.product([-1, handleLean]);
  const front = AutoMovieArchetypeMeasure.product([0.5, headDepth]);
  const glass = AutoMovieArchetypeMeasure.sum([front, windowThickness]);
  const middle = AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([0.5, headHeight])]);
  const foot = AutoMovieArchetypeMeasure.product([0.5, footDiameter]);
  const rootY = AutoMovieArchetypeMeasure.difference(neck, fall);
  const finger: Point = [
    0,
    AutoMovieArchetypeMeasure.difference(rootY, AutoMovieArchetypeMeasure.product([0.5, triggerHeight])),
    AutoMovieArchetypeMeasure.sum([offset, AutoMovieArchetypeMeasure.product([0.5, triggerDepth])]),
  ];
  const useLoftHead = headBackWidth !== undefined || headChamfer !== undefined;
  const backWidth: Measure = headBackWidth ?? 0.05;
  const chamfer: Measure = headChamfer ?? 0.008;
  const headSection = (w: Measure, z: Measure) => {
    const half = AutoMovieArchetypeMeasure.product([0.5, w]);
    const inner = AutoMovieArchetypeMeasure.difference(half, chamfer);
    const halfH = AutoMovieArchetypeMeasure.product([0.5, headHeight]);
    const upper = AutoMovieArchetypeMeasure.difference(halfH, chamfer);
    const low = AutoMovieArchetypeMeasure.product([-1, halfH]);
    const lower = AutoMovieArchetypeMeasure.sum([low, chamfer]);
    const negHalf = AutoMovieArchetypeMeasure.product([-1, half]);
    const negInner = AutoMovieArchetypeMeasure.product([-1, inner]);
    return [
      { x: negInner, y: low, z },
      { x: inner, y: low, z },
      { x: half, y: lower, z },
      { x: half, y: upper, z },
      { x: inner, y: halfH, z },
      { x: negInner, y: halfH, z },
      { x: negHalf, y: upper, z },
      { x: negHalf, y: lower, z },
    ];
  };
  const headShape: IAutoMoviePartLeaf["element"]["shape"] = useLoftHead
    ? {
        type: "loft",
        outer: [
          headSection(backWidth, AutoMovieArchetypeMeasure.product([-1, front])),
          headSection(headWidth, front),
        ],
      }
    : { type: "box", width: headWidth, height: headHeight, depth: headDepth };
  const bodyHeadColor = stated.colors?.head;
  const abs = {
    ...AutoMovieArchetypeMatter.weighed("abs"),
    ...(stated.colors?.handle === undefined ? {} : { color: stated.colors.handle }),
  };
  const glassM = {
    ...AutoMovieArchetypeMatter.weighed("glass"),
    ...(stated.colors?.window === undefined ? {} : { color: stated.colors.window }),
  };

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    "solid-foot": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, lean], [0, 0, 0, 1]), "support"),
    "solid-handle": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    "solid-head": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, middle, 0], [0, 0, 0, 1]), "support"),
    "solid-window": AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, middle, AutoMovieArchetypeMeasure.sum([front, AutoMovieArchetypeMeasure.product([0.5, windowThickness])])], [0, 0, 0, 1]),
      "support",
    ),
  };
  const gripSite: Site = AutoMovieArchetypeContact.ledge({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.sum([footHeight, AutoMovieArchetypeMeasure.product([0.5, handleLength])]), AutoMovieArchetypeMeasure.product([0.5, lean])],
      [0, handleLean, AutoMovieArchetypeMeasure.product([-1, handleLength])],
      [0, handleLength, handleLean],
    ),
    length: handleLength,
    thickness: handleDepth,
  });
  const scanSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, middle, glass], [0, 0, 1], [1, 0, 0]),
    width: windowWidth,
    depth: windowHeight,
  });
  const mountSite: Site = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, lean], [0, -1, 0], [1, 0, 0]),
    radius: foot,
  });
  bodyPorts.grip = AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support");
  bodyPorts.scanWindow = AutoMovieArchetypeLocalFrame.port(scanSite.frame, "support");
  bodyPorts.mount = AutoMovieArchetypeLocalFrame.port(mountSite.frame, "support");
  const triggerFrame = AutoMovieArchetypeLocalFrame.facing(finger, [0, 0, -1], [1, 0, 0]);
  bodyPorts.triggerMount = AutoMovieArchetypeLocalFrame.port(triggerFrame, "support");
  const pushSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing(finger, [0, 0, 1], [1, 0, 0]),
    width: triggerWidth,
    depth: triggerHeight,
  });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, { grip: gripSite, scanWindow: scanSite, mount: mountSite })),
      trigger: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        root: AutoMovieArchetypeLocalFrame.port(triggerFrame, "base"),
        "solid-lever": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, rootY, offset], [0, 1, 0], [0, 0, 1]), "support"),
        triggerPush: AutoMovieArchetypeLocalFrame.port(pushSite.frame, "support"),
      }, { triggerPush: pushSite })),
      "body-foot": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...abs, shape: { type: "tube", stations: [{ y: 0, outer: foot, inner: 0 }, { y: footHeight, outer: foot, inner: 0 }] }, weight: { type: "allocated", share: 0.02 } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(drawings?.["body-foot"] === undefined ? {} : { drawing: drawings["body-foot"] }),
      })),
      "body-handle": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...abs,
          shape: {
            type: "strut",
            from: { part: null, offset: { x: 0, y: footHeight, z: lean } },
            to: { part: null, offset: { x: 0, y: neck, z: 0 } },
            section: { width: handleWidth, depth: handleDepth },
          },
          weight: { type: "allocated", share: 0.06 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(drawings?.["body-handle"] === undefined ? {} : { drawing: drawings["body-handle"] }),
      })),
      "body-head": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...abs,
          ...(bodyHeadColor === undefined ? {} : { color: bodyHeadColor }),
          shape: headShape,
          weight: { type: "allocated", share: 0.075 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(drawings?.["body-head"] === undefined ? {} : { drawing: drawings["body-head"] }),
      })),
      "body-window": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...glassM, shape: { type: "box", width: windowWidth, height: windowHeight, depth: windowThickness }, weight: { type: "allocated", share: 0.004 } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(drawings?.["body-window"] === undefined ? {} : { drawing: drawings["body-window"] }),
      })),
      "trigger-lever": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...abs,
          shape: {
            type: "extrusion",
            outer: [
              { x: 0, y: 0 },
              { x: triggerDepth, y: 0 },
              { x: AutoMovieArchetypeMeasure.product([0.5, triggerDepth]), y: AutoMovieArchetypeMeasure.product([-0.5, triggerHeight]) },
              { x: triggerDepth, y: AutoMovieArchetypeMeasure.product([-1, triggerHeight]) },
              { x: 0, y: AutoMovieArchetypeMeasure.product([-1, triggerHeight]) },
            ],
            depth: triggerWidth,
          },
          weight: { type: "allocated", share: 0.003 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(drawings?.["trigger-lever"] === undefined ? {} : { drawing: drawings["trigger-lever"] }),
      })),
    },
    joins: {
      "body-foot": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-foot"), AutoMovieArchetypePart.ref("body-foot", "origin")),
      "body-handle": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-handle"), AutoMovieArchetypePart.ref("body-handle", "origin")),
      "body-head": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-head"), AutoMovieArchetypePart.ref("body-head", "origin")),
      "body-window": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-window"), AutoMovieArchetypePart.ref("body-window", "origin")),
      "trigger-lever": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trigger", "solid-lever"), AutoMovieArchetypePart.ref("trigger-lever", "origin")),
      trigger: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "triggerMount"), AutoMovieArchetypePart.ref("trigger", "root"), [0, triggerTravel]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      scanWindow: AutoMovieArchetypePart.ref("body", "scanWindow"),
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      triggerPush: AutoMovieArchetypePart.ref("trigger", "triggerPush"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      scanWindow: AutoMovieArchetypePart.ref("body", "scanWindow"),
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      triggerPush: AutoMovieArchetypePart.ref("trigger", "triggerPush"),
    },
    controls: { trigger: { joint: "trigger" } },
    totalKg: mass,
  });
}

function declareCounter(
  stated: Omit<AutoMovieArchetypeRetailCheckout.IPartParams, "kind" | "slats" | "mass" | "drawings">,
  slats: number | undefined,
  mass: number,
  drawings: AutoMovieArchetypeRetailCheckout.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const length: Measure = stated.length ?? 2.4;
  const depth: Measure = stated.depth ?? 0.9;
  const height: Measure = stated.height ?? 0.95;
  const topThickness: Measure = stated.topThickness ?? 0.04;
  const inlayProud: Measure = stated.inlayProud ?? 0.003;
  const toeKick: Measure = stated.toeKick ?? 0.1;
  const toeRecess: Measure = stated.toeRecess ?? 0.05;
  const beltLength: Measure = stated.beltLength ?? 1.1;
  const beltWidth: Measure = stated.beltWidth ?? 0.55;
  const beltThickness: Measure = stated.beltThickness ?? 0.01;
  const scannerLength: Measure = stated.scannerLength ?? 0.35;
  const scannerWidth: Measure = stated.scannerWidth ?? 0.45;
  const packingLength: Measure = stated.packingLength ?? 0.7;
  const ledgeDepth: Measure = stated.ledgeDepth ?? 0.25;
  const ledgeThickness: Measure = stated.ledgeThickness ?? 0.03;
  const baggingReach: Measure = stated.baggingReach ?? 0.22;
  const baggingRadius: Measure = stated.baggingRadius ?? 0.06;
  const wireDiameter: Measure = stated.wireDiameter ?? 0.01;

  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const negZ: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const plate: Measure = AutoMovieArchetypeMeasure.difference(height, inlayProud);
  const under: Measure = AutoMovieArchetypeMeasure.difference(plate, topThickness);
  const glassEnd: Measure = AutoMovieArchetypeMeasure.difference(x, packingLength);
  const head: Measure = AutoMovieArchetypeMeasure.difference(glassEnd, scannerLength);
  const tail: Measure = AutoMovieArchetypeMeasure.difference(head, beltLength);
  const beltRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, beltThickness]);
  const beltLap: Measure = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.difference(beltLength, beltThickness)]),
    AutoMovieArchetypeMeasure.product([Math.PI, beltThickness]),
  ]);
  const wire: Measure = AutoMovieArchetypeMeasure.product([0.5, wireDiameter]);
  const hookY: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(under, baggingRadius), wire);
  const straight: Measure = AutoMovieArchetypeMeasure.difference(baggingReach, baggingRadius);

  const pine = AutoMovieArchetypeMatter.weighed("pine");
  const rubber = AutoMovieArchetypeMatter.weighed("rubber");
  const glassM = AutoMovieArchetypeMatter.weighed("glass");
  const steel = AutoMovieArchetypeMatter.weighed("steel");
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};

  const addBlock = (key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, low: Point, high: Point, share: number): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${key}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  addBlock("plinth", pine, [AutoMovieArchetypeMeasure.sum([negX, toeRecess]), 0, AutoMovieArchetypeMeasure.sum([negZ, toeRecess])], [AutoMovieArchetypeMeasure.difference(x, toeRecess), toeKick, AutoMovieArchetypeMeasure.difference(z, toeRecess)], 8);
  addBlock("body", pine, [negX, toeKick, negZ], [x, under, z], 50);
  addBlock("top", pine, [negX, under, negZ], [x, plate, z], 18);
  addBlock("belt", rubber, [tail, AutoMovieArchetypeMeasure.difference(height, beltThickness), AutoMovieArchetypeMeasure.product([-0.5, beltWidth])], [head, height, AutoMovieArchetypeMeasure.product([0.5, beltWidth])], 4);
  addBlock("scannerBed", glassM, [head, plate, AutoMovieArchetypeMeasure.product([-0.5, scannerWidth])], [glassEnd, height, AutoMovieArchetypeMeasure.product([0.5, scannerWidth])], 1);
  addBlock("ledge", pine, [negX, AutoMovieArchetypeMeasure.difference(under, ledgeThickness), z], [x, under, AutoMovieArchetypeMeasure.sum([z, ledgeDepth])], 4);

  uses["body-hook"] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: { ...steel, shape: { type: "tube", stations: [{ y: 0, outer: wire, inner: 0 }, { y: straight, outer: wire, inner: 0 }] }, weight: { type: "allocated", share: 0.1 } },
    ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
  }));
  bodyPorts["solid-hook"] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([x, hookY, 0], [1, 0, 0], [0, 0, 1]), "support");
  joins["body-hook"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-hook"), AutoMovieArchetypePart.ref("body-hook", "origin"));

  uses["body-hookCurl"] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: { ...steel, shape: { type: "torus", radius: baggingRadius, tube: wire, arc: { from: 0, to: 90 } }, weight: { type: "allocated", share: 0.06 } },
    ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
  }));
  bodyPorts["solid-hookCurl"] = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.sum([x, straight]), AutoMovieArchetypeMeasure.sum([hookY, baggingRadius]), 0], [0, 0, 1], [1, 0, 0]),
    "support",
  );
  joins["body-hookCurl"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-hookCurl"), AutoMovieArchetypePart.ref("body-hookCurl", "origin"));

  const ports: Record<string, IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef> = {};
  for (const [key, site] of [
    ["belt", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([tail, head])]), height, 0], [0, 1, 0], [1, 0, 0]), width: beltLength, depth: beltWidth })],
    ["scannerTop", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([head, glassEnd])]), height, 0], [0, 1, 0], [1, 0, 0]), width: scannerLength, depth: scannerWidth })],
    ["baggingHook", AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, straight])]), AutoMovieArchetypeMeasure.sum([hookY, wire]), 0], [0, 1, 0], [1, 0, 0]), length: straight })],
    ["customerEdge", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, under, AutoMovieArchetypeMeasure.sum([z, AutoMovieArchetypeMeasure.product([0.5, ledgeDepth])])], [0, 1, 0], [1, 0, 0]), width: length, depth: ledgeDepth })],
  ] as const) {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref("body", key);
    sites[key] = AutoMovieArchetypePart.ref("body", key);
  }

  const treadFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]);
  const ribPart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        tread: AutoMovieArchetypeLocalFrame.port(treadFrame, "support"),
        origin: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, BELT_RIB.height]), 0, 0], [0, 0, 0, 1]), "support"),
      }, {
        tread: AutoMovieArchetypeContact.pad({ frame: treadFrame, width: BELT_RIB.pitch, depth: beltWidth, material: "rubber" }),
      })),
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...rubber, shape: { type: "box", width: BELT_RIB.height, height: beltWidth, depth: beltRadius }, weight: { type: "drawing" } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
    },
    joins: { rib: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "origin"), AutoMovieArchetypePart.ref("body", "origin")) },
    ports: { tread: AutoMovieArchetypePart.ref("mount", "tread") },
    sites: { tread: AutoMovieArchetypePart.ref("mount", "tread") },
  });
  const beltCourse: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "anchor",
    uses: {
      anchor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, {})),
      rib: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(ribPart), {
        shape: { type: "oval", radius: beltRadius, lap: beltLap },
        spacing: { most: BELT_RIB.pitch },
        travels: { by: "run", step: "distance", closed: true },
      }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("anchor", "base"), slat: { use: "rib", name: "tread", each: "copy" } },
    sites: { slat: { use: "rib", name: "tread", each: "copy" } },
    controls: { run: { channel: "run" } },
    rig: {
      channels: [{ id: "run", unit: "m", rest: 0, range: slats === undefined ? null : { least: 0, most: beltLength } }],
    },
  });

  const beltFrame = AutoMovieArchetypeLocalFrame.facing(
    [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([tail, head])]), AutoMovieArchetypeMeasure.difference(height, beltRadius), 0],
    [0, 0, -1],
    [0, -1, 0],
  );
  bodyPorts.beltCourseMount = AutoMovieArchetypeLocalFrame.port(beltFrame, "support");
  uses.beltCourse = AutoMovieArchetypePart.use(beltCourse);
  joins.beltCourse = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "beltCourseMount"), AutoMovieArchetypePart.ref("beltCourse", "base"));
  const controls: Record<string, IAutoMoviePartAssembly.Control> = { run: AutoMovieArchetypePart.ref("beltCourse", "run") };

  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];
  if (slats !== undefined) {
    const slatFrame = AutoMovieArchetypeLocalFrame.facing([tail, height, 0], [1, 0, 0], [0, 0, 1]);
    bodyPorts.slatRunMount = AutoMovieArchetypeLocalFrame.port(slatFrame, "support");
    uses.slatRun = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      root: AutoMovieArchetypeLocalFrame.port(slatFrame, "base"),
      loadsMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([tail, height, 0], [0, 0, 0, 1]), "support"),
    }, {}));
    joins.slatRun = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "slatRunMount"), AutoMovieArchetypePart.ref("slatRun", "root"), [0, beltLength], { drive: "follower" });
    controls.slatRun = { joint: "slatRun" };
    const patch = AutoMovieArchetypePart.frame(
      { slat: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support") },
      { slat: AutoMovieArchetypeContact.pad({ frame: IDENTITY_FRAME, width: AutoMovieArchetypeMeasure.ratio(beltLength, slats), depth: beltWidth }) },
    );
    const loads = AutoMovieArchetypePart.assemble({
      base: "anchor",
      uses: {
        anchor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, {})),
        patch: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(patch), {
          shape: { type: "line", along: "x", align: "min", length: beltLength, space: "around" },
          count: slats,
          least: 0,
        }),
      },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("anchor", "base"), slat: { use: "patch", name: "slat", each: "copy" } },
      sites: { slat: { use: "patch", name: "slat", each: "copy" } },
    });
    uses.loads = AutoMovieArchetypePart.use(loads);
    joins.loads = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("slatRun", "loadsMount"), AutoMovieArchetypePart.ref("loads", "base"));
    ports.slat = { use: "loads", name: "slat", each: "copy" };
    sites.slat = { use: "loads", name: "slat", each: "copy" };
    couplings.push(AutoMovieArchetypeCoupling.follow({ id: "slatRunFollows", leader: "run", follower: "slatRun" }));
  } else {
    ports.slat = { use: "beltCourse", name: "slat", each: "copy" };
    sites.slat = { use: "beltCourse", name: "slat", each: "copy" };
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(couplings.length === 0 ? {} : { rig: { couplings } }),
    totalKg: mass,
    ...(slats === undefined ? {} : {
      draw: AutoMovieArchetypeDraw.draw({
        family: "retailCheckout",
        units: { slats: "" },
        fixed: { slats },
        limits: { slats: AutoMovieArchetypeDraw.limitCount(1, "The belt carries at least one load patch.", MOST_COPIES) },
      }),
    }),
  });
}
