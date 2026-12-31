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
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHingedCabinet } from "../../../templates/furniture/AutoMovieArchetypeHingedCabinet";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const INCH: number = AutoMovieArchetypeUnits.INCH;
const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const WARDROBE_MODELS: Readonly<Record<string, Readonly<{ swing: number }>>> = {
  "CLIP top 95": { swing: 95 },
  "CLIP top 110": { swing: 110 },
};
const LOCKER_MODELS: Readonly<Record<string, Readonly<{ width: number; depth: number }>>> = {
  "12x12": { width: 12 * INCH, depth: 12 * INCH },
  "12x15": { width: 12 * INCH, depth: 15 * INCH },
  "12x18": { width: 12 * INCH, depth: 18 * INCH },
  "15x18": { width: 15 * INCH, depth: 18 * INCH },
  "18x18": { width: 18 * INCH, depth: 18 * INCH },
  "18x21": { width: 18 * INCH, depth: 21 * INCH },
};

/** Declare a two-door wardrobe or single-tier steel locker without calling `Storage`. */
export function declareHingedCabinetPart(
  params: AutoMovieArchetypeHingedCabinet.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "wardrobe", model, mass, drawings, ...stated } = params;
  const locker: boolean = kind === "locker";
  const material: AutoMovieArchetypeMatter.Kind = locker ? "steel" : "birch";
  const matter = AutoMovieArchetypeMatter.weighed(material);
  const steel = AutoMovieArchetypeMatter.weighed("steel");
  const modelMap = locker ? LOCKER_MODELS : WARDROBE_MODELS;
  const modelData = model === undefined ? (locker ? LOCKER_MODELS["12x18"] : WARDROBE_MODELS["CLIP top 95"]) : modelMap[model];

  const width: Measure = stated.width ?? (locker ? ((modelData as { width?: number })?.width ?? 12 * INCH) : 1.2);
  const depth: Measure = stated.depth ?? (locker ? ((modelData as { depth?: number })?.depth ?? 18 * INCH) : 0.6);
  const height: Measure = stated.height ?? (locker ? 72 * INCH : 2);
  const panel: Measure = stated.panel ?? 0.02;
  const leaf: Measure = stated.leaf ?? 0.02;
  const foot: Measure = locker ? (stated.legs ?? 6 * INCH) : 0;
  const legWidth: Measure = stated.legWidth ?? 0.03;
  const shelfHeight: Measure = stated.shelfHeight ?? 48 * INCH;
  const pullHeight: Measure = stated.pullHeight ?? 1.0425;
  const pullInset: Measure = stated.pullInset ?? 0.04;
  const pullLength: Measure = stated.pullLength ?? 0.12;
  const pullDiameter: Measure = stated.pullDiameter ?? 0.012;
  const pullClearance: Measure = stated.pullClearance ?? 0.03;
  const swing: Measure = stated.swing ?? (locker ? 120 : ((modelData as { swing?: number })?.swing ?? 95));

  const crown: Measure = AutoMovieArchetypeMeasure.sum([foot, height]);
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const rear: Measure = AutoMovieArchetypeMeasure.product([-0.5, depth]);
  const face: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const mouth: Measure = AutoMovieArchetypeMeasure.difference(face, leaf);
  const inner: Measure = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, panel]));
  const back: Measure = AutoMovieArchetypeMeasure.sum([rear, panel]);
  const ground: Measure = AutoMovieArchetypeMeasure.sum([foot, panel]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const addBlock = (member: string, mp: Record<string, IAutoMoviePartPort>, key: string, low: Point, high: Point, share: number): void => {
    const id = `${member}-${key}`;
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
    const mount = `solid-${key}`;
    mp[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const westIn = AutoMovieArchetypeMeasure.sum([negX, panel]);
  const eastIn = AutoMovieArchetypeMeasure.difference(x, panel);
  addBlock("body", bodyPorts, "left", [eastIn, foot, rear], [x, crown, mouth], 4);
  addBlock("body", bodyPorts, "right", [negX, foot, rear], [westIn, crown, mouth], 4);
  addBlock("body", bodyPorts, "back", [westIn, foot, rear], [eastIn, crown, back], 4);
  addBlock("body", bodyPorts, "roof", [westIn, AutoMovieArchetypeMeasure.difference(crown, panel), back], [eastIn, crown, mouth], 4);
  addBlock("body", bodyPorts, "bottom", [AutoMovieArchetypeMeasure.product([-0.5, inner]), foot, back], [AutoMovieArchetypeMeasure.product([0.5, inner]), ground, mouth], 3);

  if (locker) {
    const legDrawing = drawings?.["body-leg"];
    uses["body-leg"] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...steel, shape: { type: "box", width: legWidth, height: foot, depth: legWidth }, weight: { type: "allocated", share: 0.3 } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(legDrawing === undefined ? {} : { drawing: legDrawing }),
      })),
      [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
    );
    const lx = AutoMovieArchetypeMeasure.difference(x, AutoMovieArchetypeMeasure.product([0.5, legWidth]));
    const lz = AutoMovieArchetypeMeasure.difference(face, AutoMovieArchetypeMeasure.product([0.5, legWidth]));
    const ly = AutoMovieArchetypeMeasure.product([0.5, foot]);
    for (const [copy, sx, sz] of [
      ["frontLeft", lx, lz],
      ["frontRight", AutoMovieArchetypeMeasure.product([-1, lx]), lz],
      ["rearLeft", lx, AutoMovieArchetypeMeasure.product([-1, lz])],
      ["rearRight", AutoMovieArchetypeMeasure.product([-1, lx]), AutoMovieArchetypeMeasure.product([-1, lz])],
    ] as const) {
      const mount = `solid-leg-${copy}`;
      bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sx, ly, sz], [0, 0, 0, 1]), "support");
      joins[`body-leg-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref("body-leg", "origin", copy));
    }
    const over = AutoMovieArchetypeMeasure.sum([foot, shelfHeight]);
    addBlock("body", bodyPorts, "shelf1", [AutoMovieArchetypeMeasure.product([-0.5, inner]), AutoMovieArchetypeMeasure.difference(over, panel), back], [AutoMovieArchetypeMeasure.product([0.5, inner]), over, mouth], 2);
    const shelfSite: Site = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([0, over, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([back, mouth])])], [0, 1, 0], [1, 0, 0]),
      width: inner,
      depth: AutoMovieArchetypeMeasure.difference(mouth, back),
    });
    bodyPorts.shelf1 = AutoMovieArchetypeLocalFrame.port(shelfSite.frame, "support");
    bodySites.shelf1 = shelfSite;
    ports.shelf1 = AutoMovieArchetypePart.ref("body", "shelf1");
    sites.shelf1 = AutoMovieArchetypePart.ref("body", "shelf1");
  }

  for (const [key, site] of [
    ["push", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([x, AutoMovieArchetypeMeasure.product([0.5, crown]), 0], [1, 0, 0], [0, 0, 1]), width: depth, depth: crown })],
    ["top", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, crown, 0], [0, 1, 0], [1, 0, 0]), width, depth })],
  ] as const) {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  }

  const addDoor = (doorName: string, pullName: string, sign: 1 | -1, doorWidth: Measure): void => {
    const edge = AutoMovieArchetypeMeasure.product([sign, x]);
    const free = AutoMovieArchetypeMeasure.difference(edge, AutoMovieArchetypeMeasure.product([sign, doorWidth]));
    const [west, east] = sign === 1 ? [free, edge] : [edge, free];
    const mp: Record<string, IAutoMoviePartPort> = {};
    const doorFrame = AutoMovieArchetypeLocalFrame.facing([edge, pullHeight, face], [0, sign, 0], [-sign, 0, 0]);
    bodyPorts[`${doorName}Mount`] = AutoMovieArchetypeLocalFrame.port(doorFrame, "support");
    mp.root = AutoMovieArchetypeLocalFrame.port(doorFrame, "base");
    addBlock(doorName, mp, "leaf", [west, foot, mouth], [east, crown, face], 12);

    const pullX = AutoMovieArchetypeMeasure.sum([free, AutoMovieArchetypeMeasure.product([sign, pullInset])]);
    const radius = AutoMovieArchetypeMeasure.product([0.5, pullDiameter]);
    const stand = AutoMovieArchetypeMeasure.sum([pullClearance, radius]);
    const outZ = AutoMovieArchetypeMeasure.sum([face, stand]);
    const inset = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(pullLength, pullDiameter)]);
    const addBar = (key: string, len: Measure, at: Point, out: readonly [number, number, number]): void => {
      const id = `${doorName}-${key}`;
      uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...steel,
          shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: len, outer: radius, inner: 0 }] },
          weight: { type: "allocated", share: 0.1 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      }));
      mp[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.facing(at, out, [1, 0, 0]),
        "support",
      );
      joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(doorName, `solid-${key}`), AutoMovieArchetypePart.ref(id, "origin"));
    };
    addBar("pull", pullLength, [pullX, AutoMovieArchetypeMeasure.difference(pullHeight, AutoMovieArchetypeMeasure.product([0.5, pullLength])), outZ], [0, 1, 0]);
    addBar("pullFoot1", stand, [pullX, AutoMovieArchetypeMeasure.difference(pullHeight, inset), face], [0, 0, 1]);
    addBar("pullFoot2", stand, [pullX, AutoMovieArchetypeMeasure.sum([pullHeight, inset]), face], [0, 0, 1]);

    const pullSite: Site = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([pullX, pullHeight, outZ], [0, 0, 1], [0, 1, 0]),
      length: pullLength,
      radius,
    });
    mp[pullName] = AutoMovieArchetypeLocalFrame.port(pullSite.frame, "support");
    uses[doorName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mp, { [pullName]: pullSite }));
    joins[doorName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${doorName}Mount`), AutoMovieArchetypePart.ref(doorName, "root"), [0, swing]);
    controls[doorName] = { joint: doorName };
    ports[pullName] = AutoMovieArchetypePart.ref(doorName, pullName);
    sites[pullName] = AutoMovieArchetypePart.ref(doorName, pullName);
  };

  if (locker) {
    addDoor("door", "doorPull", -1, width);
  } else {
    addDoor("leftDoor", "leftPull", 1, x);
    addDoor("rightDoor", "rightPull", -1, x);
  }

  const drawn = locker
    ? AutoMovieArchetypeDraw.draw({ family: kind, units: {}, choices: { model: AutoMovieArchetypeDraw.choice<string, Exclude<AutoMovieArchetypeHingedCabinet.LockerSize, "specimen">>({
        value: model as Exclude<AutoMovieArchetypeHingedCabinet.LockerSize, "specimen">,
        options: { "12x12": {}, "12x15": {}, "12x18": {}, "15x18": {}, "18x18": {}, "18x21": {} },
      }) } })
    : AutoMovieArchetypeDraw.draw({ family: kind, units: {}, choices: { model: AutoMovieArchetypeDraw.choice<string, Exclude<AutoMovieArchetypeHingedCabinet.Hinge, "specimen">>({
        value: model as Exclude<AutoMovieArchetypeHingedCabinet.Hinge, "specimen">,
        options: { "CLIP top 95": {}, "CLIP top 110": {} },
      }) } });

  uses.body = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(bodyPorts, bodySites),
    model === undefined ? undefined : {
      draw: drawn,
    },
  );

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(locker ? {} : {
      rig: {
        symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftDoor", "rightDoor"], ["leftPull", "rightPull"]] })],
      },
    }),
    totalKg: mass ?? (locker ? 35 : 70),
  });
}
