import type {
  AutoMovieModelUnit,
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeAtm } from "../../../templates/architecture/AutoMovieArchetypeAtm";
import { ATM_CONSTANTS } from "./ATM_CONSTANTS";
const { ATM_BANDS, ATM_BUILD, ATM_COLORS, ATM_REFERENCE, ATM_UNITS } = ATM_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const sqrt = AutoMovieArchetypeMeasure.sqrt;
const least = AutoMovieArchetypeMeasure.least;
const greatest = AutoMovieArchetypeMeasure.greatest;

const SLOTS = ["cardReader", "cash", "receipt"] as const;
type Slot = (typeof SLOTS)[number];
type DrawDim = AutoMovieArchetypeAtm.Dimension | `${Slot}${"X" | "Distance" | "Rise"}`;

const DRAW_UNITS: Readonly<Record<DrawDim, AutoMovieModelUnit>> = {
  ...ATM_UNITS,
  cardReaderDistance: "m", cardReaderRise: "m", cardReaderX: "m",
  cashDistance: "m", cashRise: "m", cashX: "m",
  receiptDistance: "m", receiptRise: "m", receiptX: "m",
};

const KEY_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });
const CAB_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.03 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(shape: Shape, material: string, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated", share: 1 } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a freestanding cash machine with keypad, slots and recessed screen as a reusable part. */
export function declareAtmPart(params: AutoMovieArchetypeAtm.IPartParams = {}): IAutoMoviePartAssembly {
  const sizes = params.sizes ?? "published";
  const build: AutoMovieArchetypeAtm.IBuild = { ...ATM_BUILD, ...params.build };
  const { pocket, bezel, shelf, keypad, screen } = build;
  const colors: Readonly<Record<string, string>> = { ...ATM_COLORS, ...params.colors };

  const width: M = params.width ?? ATM_REFERENCE.width;
  const height: M = params.height ?? ATM_REFERENCE.height;
  const depth: M = params.depth ?? ATM_REFERENCE.depth;
  const mass: M = params.mass ?? ATM_REFERENCE.mass;

  const halfW: M = mul([0.5, width]);
  const halfH: M = mul([0.5, height]);
  const halfD: M = mul([0.5, depth]);
  const across = (col: M): M => mul([col, keypad.pitch]);
  const cols = keypad.keys.map((k) => k.column) as [number, number, ...number[]];
  const rows = keypad.keys.map((k) => k.row) as [number, number, ...number[]];
  const minCol = least(cols);
  const maxCol = greatest(cols);
  const minRow = least(rows);
  const maxRow = greatest(rows);
  const hLen: M = diff(maxCol, minCol);
  const vLen: M = diff(maxRow, minRow);
  const hMid: M = mul([0.5, sum([minCol, maxCol])]);
  const vMid: M = mul([0.5, sum([minRow, maxRow])]);
  const rim: M = sum([keypad.cap, mul([2, keypad.margin])]);
  const fromEdge = (back: M): M => sum([halfD, diff(shelf.out, back)]);
  const keyZ = (row: M): M => fromEdge(diff(keypad.depth, across(row)));

  const slotX = {} as Record<Slot, M>;
  for (const id of SLOTS) {
    const s = build.slots[id];
    const rise: M = diff(s.y, keypad.height);
    const mag: M = sqrt(diff(mul([s.fromKey, s.fromKey]), mul([rise, rise])));
    slotX[id] = mul([s.side, mag]);
  }

  const screenDepth: M = diff(sum([pocket, shelf.out]), screen.depth);
  const screenFrontZ: M = fromEdge(screen.depth);
  const keypadHeight: M = diff(diff(keypad.height, keypad.proud), shelf.top);

  const outer = AutoMovieArchetypeOutline.rectangle({ width, height, middle: [0, halfH] });
  const holes = [
    AutoMovieArchetypeOutline.rectangle({ width: screen.width, height: screen.height, middle: [0, screen.y] }),
    ...SLOTS.map((id) =>
      AutoMovieArchetypeOutline.rectangle({
        width: build.slots[id].width,
        height: build.slots[id].height,
        middle: [slotX[id], build.slots[id].y],
      }),
    ),
  ];

  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    front: AutoMovieArchetypeContact.pad({ width, depth: height, frame: place([0, halfH, halfD], [0, 0, 1], [1, 0, 0]) }),
    side: AutoMovieArchetypeContact.pad({ width: depth, depth: height, frame: place([halfW, halfH, 0], [1, 0, 0], [0, 0, -1]) }),
    face: AutoMovieArchetypeContact.pad({ width: screen.width, depth: screen.height, frame: place([0, screen.y, screenFrontZ], [0, 0, 1], [1, 0, 0]) }),
  };
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    cabinet: { frame: place([0, halfH, mul([-0.5, pocket])]), accepts: "support" },
    "cabinet-front": { frame: place([0, 0, diff(halfD, mul([0.5, pocket]))]), accepts: "support" },
    screen: { frame: place([0, screen.y, diff(screenFrontZ, mul([0.5, screenDepth]))]), accepts: "support" },
    shelf: { frame: place([0, diff(shelf.top, mul([0.5, shelf.thickness])), sum([halfD, mul([0.5, shelf.out])])]), accepts: "support" },
    keypad: { frame: place([across(hMid), sum([shelf.top, mul([0.5, keypadHeight])]), keyZ(vMid)]), accepts: "support" },
    front: { frame: bodySites.front.frame, accepts: "support" },
    side: { frame: bodySites.side.frame, accepts: "support" },
    face: { frame: bodySites.face.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    cabinet: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height, depth: diff(depth, pocket) }, "composite", colors.cabinet, CAB_DRAWING)),
    "cabinet-front": AutoMovieArchetypePart.use(solidLeaf({ type: "extrusion", outer, holes, depth: pocket }, "composite", colors.cabinet)),
    screen: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: screen.width, height: screen.height, depth: screenDepth }, "glass", colors.screen)),
    shelf: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height: shelf.thickness, depth: shelf.out }, "composite", colors.fitting, CAB_DRAWING)),
    keypad: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: sum([across(hLen), rim]), height: keypadHeight, depth: sum([across(vLen), rim]) }, "composite", colors.fitting, CAB_DRAWING)),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    cabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cabinet"), AutoMovieArchetypePart.ref("cabinet", "origin")),
    "cabinet-front": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cabinet-front"), AutoMovieArchetypePart.ref("cabinet-front", "origin")),
    screen: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "screen"), AutoMovieArchetypePart.ref("screen", "origin")),
    shelf: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shelf"), AutoMovieArchetypePart.ref("shelf", "origin")),
    keypad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "keypad"), AutoMovieArchetypePart.ref("keypad", "origin")),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    front: AutoMovieArchetypePart.ref("frame", "front"),
    side: AutoMovieArchetypePart.ref("frame", "side"),
    face: AutoMovieArchetypePart.ref("frame", "face"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    front: AutoMovieArchetypePart.ref("frame", "front"),
    side: AutoMovieArchetypePart.ref("frame", "side"),
    face: AutoMovieArchetypePart.ref("frame", "face"),
  };
  const controls: Record<string, { readonly joint: string }> = {};

  for (const id of SLOTS) {
    const slot = build.slots[id];
    const bezelDepth: M = diff(shelf.out, slot.depth);
    const bezelFrontZ: M = fromEdge(slot.depth);
    const site = AutoMovieArchetypeContact.point({ frame: place([slotX[id], slot.y, bezelFrontZ], [0, 0, 1], [1, 0, 0]) });
    bodySites[id] = site;
    framePorts[`${id}-bezel`] = { frame: place([slotX[id], slot.y, diff(bezelFrontZ, mul([0.5, bezelDepth]))]), accepts: "support" };
    framePorts[id] = { frame: site.frame, accepts: "support" };
    uses[`${id}-bezel`] = AutoMovieArchetypePart.use(
      solidLeaf(
        {
          type: "extrusion",
          outer: AutoMovieArchetypeOutline.rectangle({ width: sum([slot.width, mul([2, bezel])]), height: sum([slot.height, mul([2, bezel])]) }),
          holes: [AutoMovieArchetypeOutline.rectangle({ width: slot.width, height: slot.height })],
          depth: bezelDepth,
        },
        "composite",
        colors.bezel,
      ),
    );
    joins[`${id}-bezel`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${id}-bezel`), AutoMovieArchetypePart.ref(`${id}-bezel`, "origin"));
    ports[id] = AutoMovieArchetypePart.ref("frame", id);
    sites[id] = AutoMovieArchetypePart.ref("frame", id);
  }

  for (const { id, column, row, color = "key" } of keypad.keys) {
    const x: M = across(column);
    const z: M = keyZ(row);
    const capColor = colors[color] ?? color;
    const faceSiteName = `${id}Face`;
    const faceSite = AutoMovieArchetypeContact.pad({
      width: keypad.cap,
      depth: keypad.cap,
      frame: place([0, mul([0.5, keypad.proud]), 0], [0, 1, 0], [1, 0, 0]),
    });
    const capLeaf = AutoMovieArchetypePart.leaf({
      element: { shape: { type: "box", width: keypad.cap, height: keypad.proud, depth: keypad.cap }, material: "composite", color: capColor, weight: { type: "allocated", share: 1 } },
      ports: { press: { frame: place([0, mul([0.5, keypad.proud]), 0], [0, -1, 0], [1, 0, 0]), accepts: "base" }, [faceSiteName]: { frame: faceSite.frame, accepts: "support" } },
      sites: { [faceSiteName]: faceSite },
      drawing: KEY_DRAWING,
    });
    const keyAssembly = AutoMovieArchetypePart.assemble({
      base: "mount",
      uses: {
        mount: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ press: { frame: place([0, 0, 0], [0, -1, 0], [1, 0, 0]), accepts: "both" } })),
        cap: AutoMovieArchetypePart.use(capLeaf),
      },
      joins: { cap: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "press"), AutoMovieArchetypePart.ref("cap", "press")) },
      ports: { press: AutoMovieArchetypePart.ref("mount", "press"), [faceSiteName]: AutoMovieArchetypePart.ref("cap", faceSiteName) },
      sites: { [faceSiteName]: AutoMovieArchetypePart.ref("cap", faceSiteName) },
    });
    framePorts[id] = { frame: place([x, keypad.height, z], [0, -1, 0], [1, 0, 0]), accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(keyAssembly);
    joins[id] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", id), AutoMovieArchetypePart.ref(id, "press"), [0, keypad.travel]);
    controls[id] = { joint: id };
    ports[faceSiteName] = AutoMovieArchetypePart.ref(id, faceSiteName);
    sites[faceSiteName] = AutoMovieArchetypePart.ref(id, faceSiteName);
  }

  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, depth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<DrawDim>({
      family: "atm",
      units: DRAW_UNITS,
      bands: sizes === "published" ? ATM_BANDS : {},
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "The ATM cabinet has a width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "The ATM cabinet has a height."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "The ATM cabinet has a depth."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the ATM cabinet in kilograms."),
      },
    }),
    uses,
    joins,
    controls,
    ports,
    sites,
    totalKg: mass,
  });
}
