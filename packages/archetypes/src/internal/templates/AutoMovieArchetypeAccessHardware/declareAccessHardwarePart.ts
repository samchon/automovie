import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeAccessHardware } from "../../../templates/architecture/AutoMovieArchetypeAccessHardware";
import { ACCESS_HARDWARE_CONSTANTS } from "./ACCESS_HARDWARE_CONSTANTS";
const { ACCESS_HARDWARE_BUILD, ACCESS_HARDWARE_COLORS, ACCESS_HARDWARE_REFERENCE, ACCESS_HARDWARE_UNITS } = ACCESS_HARDWARE_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

const KEY_LAYOUT = [
  ["keys1", -1, 1],
  ["keys2", 0, 1],
  ["keys3", 1, 1],
  ["keys4", -1, 0],
  ["keys5", 0, 0],
  ["keys6", 1, 0],
  ["keys7", -1, -1],
  ["keys8", 0, -1],
  ["keys9", 1, -1],
  ["keys0", 0, -2],
  ["enterKey", 1, -2],
] as const;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function makeSolidLeaf(
  shape: Shape,
  material: string,
  color: string,
  share: number,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material,
      color,
      weight: { type: "allocated", share },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

function makeDraw(
  params: AutoMovieArchetypeAccessHardware.IPartParams,
  fixed: Record<string, M>,
  constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [],
) {
  const numeric: Record<string, number> = {};
  // Preserve dimensions from other kinds so the draw can report them at their own paths.
  for (const [name, value] of Object.entries({ ...params, ...fixed }))
    if (Object.hasOwn(ACCESS_HARDWARE_UNITS, name) && typeof value === "number")
      numeric[name] = value;
  const options = Object.fromEntries(Object.entries(ACCESS_HARDWARE_REFERENCE).map(([kind, reference]) => {
    const limits = Object.fromEntries((Object.keys(reference) as Dimension[]).map((name) => [
      name,
      AutoMovieArchetypeDraw.limitPositive<Dimension>(ACCESS_HARDWARE_UNITS[name], `Positive ${name}.`),
    ]));
    return [kind, { limits }];
  }));
  return AutoMovieArchetypeDraw.draw<Dimension>({
    family: "accessHardware",
    units: ACCESS_HARDWARE_UNITS,
    fixed: numeric,
    choices: { kind: { value: params.kind, options } },
    constraints,
  });
}

/** Declare a key or card lying on height zero, or a keypad or doorbell mounted on the wall at `Z = 0`. */
export function declareAccessHardwarePart(
  params: AutoMovieArchetypeAccessHardware.IPartParams,
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case "key":
      return declareKey(params);
    case "keycard":
      return declareKeycard(params);
    case "accessKeypad":
      return declareKeypad(params);
    case "doorbell":
      return declareDoorbell(params);
  }
}

function declareKey(params: AutoMovieArchetypeAccessHardware.IKeyPartParams): IAutoMoviePartAssembly {
  const ref = ACCESS_HARDWARE_REFERENCE.key;
  const build = { ...ACCESS_HARDWARE_BUILD, ...params.build };
  const colors = { ...ACCESS_HARDWARE_COLORS, ...params.colors };
  const bowSize: M = params.bowSize ?? ref.bowSize;
  const bladeLength: M = params.bladeLength ?? ref.bladeLength;
  const bladeWidth: M = params.bladeWidth ?? ref.bladeWidth;
  const keyThickness: M = params.keyThickness ?? ref.keyThickness;
  const mass: M = params.mass ?? ref.mass;
  const halfBow: M = mul([0.5, bowSize]);
  const midY: M = mul([0.5, keyThickness]);
  const holeHalf: M = mul([build.bowHole, bowSize]);
  const holeCenterX: M = mul([-build.bowHolePlace, bowSize]);
  const bowOutline = AutoMovieArchetypeOutline.rectangle({ width: bowSize, height: bowSize });
  const holeOutline = AutoMovieArchetypeOutline.rectangle({
    width: mul([2, holeHalf]),
    height: mul([2, holeHalf]),
    middle: [holeCenterX, 0],
  });
  const bladeOutline = build.blade.map(({ along, across }) => ({
    x: mul([along, bladeLength]),
    y: mul([across, bladeWidth]),
  }));
  const tipX: M = sum([halfBow, bladeLength]);
  const sites: Record<string, Site> = {
    bowGrip: AutoMovieArchetypeContact.pad({
      width: halfBow,
      depth: bowSize,
      frame: place([mul([build.gripPlace, bowSize]), keyThickness, 0], [0, 1, 0], [1, 0, 0]),
    }),
    bladeAxis: AutoMovieArchetypeContact.edge({
      length: bladeLength,
      frame: place([sum([halfBow, mul([0.5, bladeLength])]), midY, 0], [0, 1, 0], [1, 0, 0]),
    }),
    tip: AutoMovieArchetypeContact.point({
      frame: place([tipX, midY, 0], [1, 0, 0], [0, 1, 0]),
    }),
  };
  const bowDrawing = params.drawings?.["body-bow"] ?? params.drawings?.["bow"] ?? AutoMovieArchetypeFinish.cut({
    unit: "wall",
    stations: [[0, 0], [0.15, 0.08], [0.85, 0.08], [1, 0]],
  });
  const bladeDrawing = params.drawings?.["body-blade"] ?? params.drawings?.["blade"] ?? AutoMovieArchetypeFinish.eased({
    edge: 0.06,
  });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: makeDraw(
      params,
      { bowSize, bladeLength, bladeWidth, keyThickness, mass },
    ),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            bow: { frame: place([0, midY, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" },
            blade: { frame: place([halfBow, midY, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" },
            bowGrip: { frame: sites.bowGrip.frame, accepts: "support" },
            bladeAxis: { frame: sites.bladeAxis.frame, accepts: "support" },
            tip: { frame: sites.tip.frame, accepts: "support" },
          },
          sites,
        ),
      ),
      bow: AutoMovieArchetypePart.use(
        makeSolidLeaf(
          { type: "extrusion", outer: bowOutline, holes: [holeOutline], depth: keyThickness },
          "brass",
          colors.bow,
          1.3,
          bowDrawing,
        ),
      ),
      blade: AutoMovieArchetypePart.use(
        makeSolidLeaf(
          { type: "extrusion", outer: bladeOutline, depth: keyThickness },
          "brass",
          colors.blade,
          3,
          bladeDrawing,
        ),
      ),
    },
    joins: {
      bow: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bow"), AutoMovieArchetypePart.ref("bow", "origin")),
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "blade"), AutoMovieArchetypePart.ref("blade", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      bowGrip: AutoMovieArchetypePart.ref("frame", "bowGrip"),
      bladeAxis: AutoMovieArchetypePart.ref("frame", "bladeAxis"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    sites: {
      bowGrip: AutoMovieArchetypePart.ref("frame", "bowGrip"),
      bladeAxis: AutoMovieArchetypePart.ref("frame", "bladeAxis"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    totalKg: mass,
  });
}

function declareKeycard(params: AutoMovieArchetypeAccessHardware.IKeycardPartParams): IAutoMoviePartAssembly {
  const ref = ACCESS_HARDWARE_REFERENCE.keycard;
  const build = { ...ACCESS_HARDWARE_BUILD, ...params.build };
  const colors = { ...ACCESS_HARDWARE_COLORS, ...params.colors };
  const cardWidth: M = params.cardWidth ?? ref.cardWidth;
  const cardHeight: M = params.cardHeight ?? ref.cardHeight;
  const cardThickness: M = params.cardThickness ?? ref.cardThickness;
  const mass: M = params.mass ?? ref.mass;
  const midY: M = mul([0.5, cardThickness]);
  const sites: Record<string, Site> = {
    pinch: AutoMovieArchetypeContact.edge({
      length: mul([build.cardPinch, cardHeight]),
      frame: place([mul([-0.5, cardWidth]), midY, 0], [-1, 0, 0], [0, 0, 1]),
    }),
    tapFace: AutoMovieArchetypeContact.pad({
      width: mul([0.5, cardWidth]),
      depth: cardHeight,
      frame: place([mul([build.cardTap, cardWidth]), cardThickness, 0], [0, 1, 0], [1, 0, 0]),
    }),
  };
  const cardDrawing = params.drawings?.["body-card"] ?? params.drawings?.["card"] ?? AutoMovieArchetypeFinish.eased({
    edge: build.cardCorner,
  });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: makeDraw(
      params,
      { cardWidth, cardHeight, cardThickness, mass },
    ),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            card: { frame: place([0, midY, 0]), accepts: "support" },
            pinch: { frame: sites.pinch.frame, accepts: "support" },
            tapFace: { frame: sites.tapFace.frame, accepts: "support" },
          },
          sites,
        ),
      ),
      card: AutoMovieArchetypePart.use(
        makeSolidLeaf(
          { type: "box", width: cardWidth, height: cardThickness, depth: cardHeight },
          "pvc",
          colors.card,
          1,
          cardDrawing,
        ),
      ),
    },
    joins: {
      card: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "card"), AutoMovieArchetypePart.ref("card", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      pinch: AutoMovieArchetypePart.ref("frame", "pinch"),
      tapFace: AutoMovieArchetypePart.ref("frame", "tapFace"),
    },
    sites: {
      pinch: AutoMovieArchetypePart.ref("frame", "pinch"),
      tapFace: AutoMovieArchetypePart.ref("frame", "tapFace"),
    },
    totalKg: mass,
  });
}

function declareKeypad(params: AutoMovieArchetypeAccessHardware.IKeypadPartParams): IAutoMoviePartAssembly {
  const ref = ACCESS_HARDWARE_REFERENCE.accessKeypad;
  const build = { ...ACCESS_HARDWARE_BUILD, ...params.build };
  const colors = { ...ACCESS_HARDWARE_COLORS, ...params.colors };
  const plateWidth: M = params.plateWidth ?? ref.plateWidth;
  const plateHeight: M = params.plateHeight ?? ref.plateHeight;
  const plateDepth: M = params.plateDepth ?? ref.plateDepth;
  const keySize: M = params.keySize ?? ref.keySize;
  const keyPitch: M = params.keyPitch ?? ref.keyPitch;
  const travel: M = params.travel ?? ref.travel;
  const mass: M = params.mass ?? ref.mass;

  const readerW: M = mul([build.readerWidth, plateWidth]);
  const readerD: M = mul([build.readerHeight, keySize]);
  const readerY: M = mul([2, keyPitch]);
  const keyD: M = mul([build.keyHeight, keySize]);
  const bodySites: Record<string, Site> = {
    cardZone: AutoMovieArchetypeContact.pad({
      width: readerW,
      depth: keySize,
      frame: place([0, readerY, sum([plateDepth, readerD])], [0, 0, 1], [1, 0, 0]),
    }),
    mountPlane: AutoMovieArchetypeContact.pad({
      width: plateWidth,
      depth: plateHeight,
      frame: place([0, 0, 0], [0, 0, -1], [1, 0, 0]),
    }),
  };
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    plate: { frame: place([0, 0, mul([0.5, plateDepth])]), accepts: "support" },
    cardReader: { frame: place([0, readerY, sum([plateDepth, mul([0.5, readerD])])]), accepts: "support" },
    cardZone: { frame: bodySites.cardZone.frame, accepts: "support" },
    mountPlane: { frame: bodySites.mountPlane.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    plate: AutoMovieArchetypePart.use(
      makeSolidLeaf(
        { type: "box", width: plateWidth, height: plateHeight, depth: plateDepth },
        "abs",
        colors.housing,
        0.2,
        params.drawings?.["body-plate"] ?? AutoMovieArchetypeFinish.eased({ edge: build.housingBevel }),
      ),
    ),
    cardReader: AutoMovieArchetypePart.use(
      makeSolidLeaf(
        { type: "box", width: readerW, height: keySize, depth: readerD },
        "abs",
        colors.reader,
        0.01,
        params.drawings?.["body-reader"] ?? AutoMovieArchetypeFinish.eased({ edge: build.readerBevel }),
      ),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.slide>> = {
    plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "plate"), AutoMovieArchetypePart.ref("plate", "origin")),
    cardReader: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cardReader"), AutoMovieArchetypePart.ref("cardReader", "origin")),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    cardZone: AutoMovieArchetypePart.ref("frame", "cardZone"),
    mountPlane: AutoMovieArchetypePart.ref("frame", "mountPlane"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    cardZone: AutoMovieArchetypePart.ref("frame", "cardZone"),
    mountPlane: AutoMovieArchetypePart.ref("frame", "mountPlane"),
  };
  const controls: Record<string, { readonly joint: string }> = {};
  const keyDrawing = AutoMovieArchetypeFinish.eased({ edge: build.keyBevel });
  for (const [name, col, row] of KEY_LAYOUT) {
    const x: M = mul([col, keyPitch]);
    const y: M = mul([row, keyPitch]);
    const faceZ: M = sum([plateDepth, keyD]);
    const capUse = `${name}Cap`;
    const face = AutoMovieArchetypeContact.pad({
      width: keySize,
      depth: keySize,
      frame: place([0, 0, mul([0.5, keyD])], [0, 0, 1], [1, 0, 0]),
    });
    const capColor = name === "enterKey" ? colors.enter : colors.key;
    framePorts[name] = { frame: place([x, y, faceZ], [0, 0, -1], [1, 0, 0]), accepts: "support" };
    uses[capUse] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: keySize, height: keySize, depth: keyD },
          material: "abs",
          color: capColor,
          weight: { type: "allocated", share: 0.003 },
        },
        ports: {
          press: { frame: place([0, 0, mul([0.5, keyD])], [0, 0, -1], [1, 0, 0]), accepts: "base" },
          [name]: { frame: face.frame, accepts: "support" },
        },
        sites: { [name]: face },
        drawing: params.drawings?.[`${name}-cap`] ?? keyDrawing,
      }),
    );
    joins[name] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("frame", name),
      AutoMovieArchetypePart.ref(capUse, "press"),
      [0, travel],
    );
    controls[name] = { joint: name };
    ports[name] = AutoMovieArchetypePart.ref(capUse, name);
    sites[name] = AutoMovieArchetypePart.ref(capUse, name);
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: makeDraw(
      params,
      { plateWidth, plateHeight, plateDepth, keySize, keyPitch, travel, mass },
      [
        { terms: { keyPitch: 1, keySize: -1 }, minimum: 0, open: "minimum", reason: "Adjacent keys need a gap." },
        { terms: { plateWidth: 1, keyPitch: -2, keySize: -1 }, minimum: 0, reason: "Three columns of keys fit the plate." },
        { terms: { plateHeight: 1, keyPitch: -4, keySize: -1 }, minimum: 0, reason: "Four rows of keys and the card zone fit the plate." },
        { terms: { keySize: build.keyHeight, travel: -1 }, minimum: 0, open: "minimum", reason: "A pressed key stays proud of the plate." },
      ],
    ),
    uses,
    joins,
    controls,
    ports,
    sites,
    totalKg: mass,
  });
}

function declareDoorbell(params: AutoMovieArchetypeAccessHardware.IDoorbellPartParams): IAutoMoviePartAssembly {
  const ref = ACCESS_HARDWARE_REFERENCE.doorbell;
  const build = { ...ACCESS_HARDWARE_BUILD, ...params.build };
  const colors = { ...ACCESS_HARDWARE_COLORS, ...params.colors };
  const plateWidth: M = params.plateWidth ?? ref.plateWidth;
  const plateHeight: M = params.plateHeight ?? ref.plateHeight;
  const plateDepth: M = params.plateDepth ?? ref.plateDepth;
  const buttonDiameter: M = params.buttonDiameter ?? ref.buttonDiameter;
  const buttonDepth: M = params.buttonDepth ?? ref.buttonDepth;
  const travel: M = params.travel ?? ref.travel;
  const mass: M = params.mass ?? ref.mass;
  const radius: M = mul([0.5, buttonDiameter]);
  const collarHeight: M = mul([build.collarHeight, buttonDepth]);
  const faceZ: M = sum([plateDepth, buttonDepth]);
  const bodySites: Record<string, Site> = {
    mountPlane: AutoMovieArchetypeContact.pad({
      width: plateWidth,
      depth: plateHeight,
      frame: place([0, 0, 0], [0, 0, -1], [1, 0, 0]),
    }),
  };
  const buttonFace = AutoMovieArchetypeContact.round({
    radius,
    frame: place([0, mul([0.5, buttonDepth]), 0], [0, 1, 0], [1, 0, 0]),
  });
  const buttonLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius, height: buttonDepth },
      material: "abs",
      color: colors.button,
      weight: { type: "allocated", share: 0.007 },
    },
    ports: {
      press: { frame: place([0, mul([0.5, buttonDepth]), 0], [0, -1, 0], [1, 0, 0]), accepts: "base" },
      button: { frame: buttonFace.frame, accepts: "support" },
    },
    sites: { button: buttonFace },
    drawing: params.drawings?.["button-cap"] ?? AutoMovieArchetypeFinish.turned({
      meridian: [[1, 0], [1, 0.85], [0.9, 1], [0, 1]],
    }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: makeDraw(
      params,
      { plateWidth, plateHeight, plateDepth, buttonDiameter, buttonDepth, travel, mass },
      [
        { terms: { plateWidth: 1, buttonDiameter: -build.collarOuter }, minimum: 0, reason: "The collar fits across the plate." },
        { terms: { plateHeight: 1, buttonDiameter: -build.collarOuter }, minimum: 0, reason: "The collar fits within the plate height." },
        { terms: { buttonDepth: 1, travel: -1 }, minimum: 0, open: "minimum", reason: "The pressed button stays proud of the plate." },
      ],
    ),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            plate: { frame: place([0, 0, mul([0.5, plateDepth])]), accepts: "support" },
            collar: { frame: place([0, 0, plateDepth], [0, 0, 1], [1, 0, 0]), accepts: "support" },
            button: { frame: place([0, 0, faceZ], [0, 0, -1], [1, 0, 0]), accepts: "support" },
            mountPlane: { frame: bodySites.mountPlane.frame, accepts: "support" },
          },
          bodySites,
        ),
      ),
      plate: AutoMovieArchetypePart.use(
        makeSolidLeaf(
          { type: "box", width: plateWidth, height: plateHeight, depth: plateDepth },
          "abs",
          colors.plate,
          0.07,
          params.drawings?.["body-plate"] ?? AutoMovieArchetypeFinish.eased({ edge: build.plateBevel }),
        ),
      ),
      collar: AutoMovieArchetypePart.use(
        makeSolidLeaf(
          {
            type: "tube",
            stations: [
              { y: 0, outer: mul([build.collarOuter, radius]), inner: mul([build.collarInner, radius]) },
              { y: collarHeight, outer: mul([build.collarOuter, radius]), inner: mul([build.collarInner, radius]) },
            ],
          },
          "abs",
          colors.collar,
          0.003,
          params.drawings?.["body-collar"] ?? AutoMovieArchetypeFinish.ring({
            section: [[0, 0], [1, 0], [1, 0.85], [0.85, 1], [0.15, 1], [0, 0.85]],
          }),
        ),
      ),
      buttonCap: AutoMovieArchetypePart.use(buttonLeaf),
    },
    joins: {
      plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "plate"), AutoMovieArchetypePart.ref("plate", "origin")),
      collar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "collar"), AutoMovieArchetypePart.ref("collar", "origin")),
      button: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "button"), AutoMovieArchetypePart.ref("buttonCap", "press"), [0, travel]),
    },
    controls: { button: { joint: "button" } },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      mountPlane: AutoMovieArchetypePart.ref("frame", "mountPlane"),
      button: AutoMovieArchetypePart.ref("buttonCap", "button"),
    },
    sites: {
      mountPlane: AutoMovieArchetypePart.ref("frame", "mountPlane"),
      button: AutoMovieArchetypePart.ref("buttonCap", "button"),
    },
    totalKg: mass,
  });
}
