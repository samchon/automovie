import type {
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
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypeWashingMachine } from "../../../templates/architecture/AutoMovieArchetypeWashingMachine";
import { WASHING_MACHINE_CONSTANTS } from "./WASHING_MACHINE_CONSTANTS";

const {
  WASHER_DRAW_UNITS,
  WASHER_BANDS,
  WASHER_BUILD,
  WASHER_COLORS,
  DRUM_SIDES,
} = WASHING_MACHINE_CONSTANTS;

type PublicDimension = AutoMovieArchetypeWashingMachine.Dimension;
type Dimension = keyof typeof WASHER_DRAW_UNITS;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const ratio = AutoMovieArchetypeMeasure.ratio;

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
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

function tubeShape(outer: M, inner: M, length: M): Shape {
  return {
    type: "tube",
    stations: [
      { y: 0, outer, inner },
      { y: length, outer, inner },
    ],
  };
}

function octagon(flat: M) {
  return [
    {
      center: { x: 0, y: 0 },
      radii: { x: flat, y: flat },
      from: { dimension: "drumHalfAngle" } as M,
      to: sum([360, { dimension: "drumHalfAngle" }]),
      segments: DRUM_SIDES,
      touch: "face" as const,
    },
  ];
}

function leaf(
  shape: Shape,
  material: string,
  color: string,
  roughness: number,
  share: number,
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

function midOf(key: PublicDimension): number {
  const entry = WASHER_BANDS[key]!;
  return "value" in entry ? entry.value : (entry.minimum + entry.maximum) / 2;
}

/**
 * Pure two-layer declaration of a front-loading washing machine with its back at `Z = 0`, whose
 * octagonal drum turns inside a tub behind a hinged round door and rubber lip.
 */
export function declareWashingMachinePart(
  params: AutoMovieArchetypeWashingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, colors: ownColors, sizes, mass: statedMass, drawings, ...stated } = params;
  const { panel, door, swing, lip, sheet, gap, shaft, handle, dial } = {
    ...WASHER_BUILD,
    ...own,
  };
  const colors = { ...WASHER_COLORS, ...ownColors };
  const specimen = sizes === "specimen";

  const fixed: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  const publicKeys: readonly PublicDimension[] = [
    "height",
    "width",
    "depth",
    "door",
    "drumFlat",
    "drumDepth",
    "lipRadius",
    "mass",
  ];
  for (const key of publicKeys) {
    const val = key === "mass" ? statedMass : stated[key];
    if (val !== undefined) fixed[key] = val;
    else if (!specimen) fixed[key] = midOf(key);
  }

  const dim = (name: Dimension): M => ({ dimension: name });
  const height = dim("height");
  const width = dim("width");
  const depth = dim("depth");
  const drumFlat = dim("drumFlat");
  const drumDepth = dim("drumDepth");
  const lipRadius = dim("lipRadius");
  const mass = dim("mass");
  const radius: M = mul([0.5, dim("door")]);
  const x: M = mul([0.5, width]);
  const front: M = diff(depth, door);
  const axis: M = diff(height, sum([panel, radius]));
  const entry: M = diff(front, lip);
  const drumFront: M = diff(entry, gap);
  const drumBack: M = diff(drumFront, drumDepth);
  const tubBack: M = diff(drumBack, sum([sheet, gap]));
  const shell = dim("drumShell");
  const tub: M = sum([dim("drumCorner"), gap]);
  const along = (z: M): P => [0, axis, z];

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
    doorMount: { frame: place([mul([-1, radius]), axis, depth], [0, -1, 0], [1, 0, 0]), accepts: "support" },
    drumMount: { frame: place(along(entry), [0, 0, 1]), accepts: "support" },
    dialMount: { frame: place([diff(x, dial.inset), diff(height, mul([0.5, panel])), sum([front, dial.length])], [0, 0, 1], [0, 1, 0]), accepts: "support" },
  };
  const exportedPorts: Record<string, IAutoMoviePartAssembly.IRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const exportedSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const addBodySolid = (
    name: string,
    shape: Shape,
    frame: IAutoMoviePartPort["frame"],
    material: string,
    color: string,
    roughness: number,
    share: number,
  ): void => {
    const id = `body-${name}`;
    bodyPorts[`solid-${name}`] = { frame, accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(leaf(shape, material, color, roughness, share, drawings?.[id]));
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${name}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  // Carcass panels
  const carcass = (name: string, low: P, high: P, share: number) => {
    const b = boxBetween(low, high);
    addBodySolid(name, b.shape, place(b.at), "steel", colors.body, 0.45, share);
  };
  carcass("left", [mul([-1, x]), 0, 0], [sum([mul([-1, x]), sheet]), height, front], 5);
  carcass("right", [diff(x, sheet), 0, 0], [x, height, front], 5);
  carcass("back", [sum([mul([-1, x]), sheet]), 0, 0], [diff(x, sheet), height, sheet], 5);
  carcass("bottom", [sum([mul([-1, x]), sheet]), 0, sheet], [diff(x, sheet), sheet, front], 5);
  carcass("roof", [sum([mul([-1, x]), sheet]), diff(height, sheet), sheet], [diff(x, sheet), height, front], 5);

  // Pierced front around the square opening enclosing the porthole
  const west: M = sum([mul([-1, x]), sheet]);
  const east: M = diff(x, sheet);
  const under: M = diff(axis, lipRadius);
  const over: M = sum([axis, lipRadius]);
  carcass("frontRail0", [west, sheet, entry], [east, under, front], 1.5);
  carcass("frontRight0", [west, under, entry], [mul([-1, lipRadius]), over, front], 1.5);
  carcass("frontLeft0", [lipRadius, under, entry], [east, over, front], 1.5);
  carcass("frontRail1", [west, over, entry], [east, diff(height, sheet), front], 1.5);

  // Rubber lip, tub, tubBack
  addBodySolid("lip", tubeShape(dim("lipOuter"), lipRadius, diff(lip, sheet)), place(along(entry), [0, 0, 1]), "rubber", colors.body, 0.9, 1.5);
  addBodySolid("tub", tubeShape(sum([tub, sheet]), tub, diff(entry, tubBack)), place(along(tubBack), [0, 0, 1]), "polypropylene", colors.body, 0.5, 12);
  addBodySolid("tubBack", tubeShape(sum([tub, sheet]), 0, sheet), place(along(diff(tubBack, sheet)), [0, 0, 1]), "polypropylene", colors.body, 0.5, 5);

  // Body sites
  const bodySites: Record<string, Site> = {
    drumAperture: {
      ...AutoMovieArchetypeContact.round({ radius: lipRadius, frame: place(along(front), [0, 0, 1]) }),
      width: mul([2, lipRadius]),
      depth: mul([2, lipRadius]),
    },
    loadMouth: AutoMovieArchetypeContact.point({ frame: place(along(front), [0, 1, 0]) }),
    drumEntry: AutoMovieArchetypeContact.point({ frame: place(along(entry), [0, 1, 0]) }),
    drumSeat: AutoMovieArchetypeContact.point({ frame: place([0, diff(axis, drumFlat), drumFront], [0, 1, 0]) }),
    top: AutoMovieArchetypeContact.pad({ width, depth, frame: place([0, height, mul([0.5, depth])], [0, 1, 0]) }),
  };
  for (const [k, s] of Object.entries(bodySites)) {
    bodyPorts[k] = { frame: s.frame, accepts: "support" };
    exportedPorts[k] = AutoMovieArchetypePart.ref("body", k);
    exportedSites[k] = AutoMovieArchetypePart.ref("body", k);
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  // Hinged door with ring, glass and upright handle
  const free: M = diff(radius, handle.inset);
  const bar: M = sum([depth, handle.radius]);
  const doorGripSite = AutoMovieArchetypeContact.grip({
    length: handle.length,
    radius: handle.radius,
    frame: place([free, axis, bar], [0, 0, 1], [0, 1, 0]),
  });
  uses.door = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      {
        root: { frame: place([mul([-1, radius]), axis, depth], [0, -1, 0], [1, 0, 0]), accepts: "base" },
        "solid-ring": { frame: place(along(front), [0, 0, 1]), accepts: "support" },
        "solid-glass": { frame: place(along(front), [0, 0, 1]), accepts: "support" },
        "solid-handle": { frame: place([free, diff(axis, mul([0.5, handle.length])), bar]), accepts: "support" },
        doorGrip: { frame: doorGripSite.frame, accepts: "support" },
      },
      { doorGrip: doorGripSite },
    ),
  );
  uses["door-ring"] = AutoMovieArchetypePart.use(leaf(tubeShape(radius, lipRadius, door), "abs", colors.ring, 0.5, 1.5, drawings?.["door-ring"]));
  uses["door-glass"] = AutoMovieArchetypePart.use(leaf(tubeShape(lipRadius, 0, mul([0.5, door])), "glass", colors.ring, 0.05, 1.5, drawings?.["door-glass"], 0.3));
  uses["door-handle"] = AutoMovieArchetypePart.use(leaf(tubeShape(handle.radius, 0, handle.length), "abs", colors.dark, 0.5, 0.1, drawings?.["door-handle"]));
  joins.door = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "doorMount"), AutoMovieArchetypePart.ref("door", "root"), [0, swing]);
  joins["door-ring"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("door", "solid-ring"), AutoMovieArchetypePart.ref("door-ring", "origin"));
  joins["door-glass"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("door", "solid-glass"), AutoMovieArchetypePart.ref("door-glass", "origin"));
  joins["door-handle"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("door", "solid-handle"), AutoMovieArchetypePart.ref("door-handle", "origin"));
  controls.door = { joint: "door" };
  exportedPorts.doorGrip = AutoMovieArchetypePart.ref("door", "doorGrip");
  exportedSites.doorGrip = AutoMovieArchetypePart.ref("door", "doorGrip");

  // Endless octagonal drum with back and shaft
  uses.drum = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame({
      root: { frame: place(along(entry), [0, 0, 1]), accepts: "base" },
      "solid-drum": { frame: place(along(sum([drumBack, mul([0.5, drumDepth])]))), accepts: "support" },
      "solid-back": { frame: place(along(diff(drumBack, mul([0.5, sheet])))), accepts: "support" },
      "solid-shaft": { frame: place(along(tubBack), [0, 0, 1]), accepts: "support" },
    }),
  );
  uses["drum-drum"] = AutoMovieArchetypePart.use(leaf({ type: "extrusion", outer: octagon(shell), holes: [octagon(drumFlat)], depth: drumDepth }, "steel", colors.metal, 0.45, 5.6, drawings?.["drum-drum"]));
  uses["drum-back"] = AutoMovieArchetypePart.use(leaf({ type: "extrusion", outer: octagon(shell), depth: sheet }, "steel", colors.metal, 0.45, 1.5, drawings?.["drum-back"]));
  uses["drum-shaft"] = AutoMovieArchetypePart.use(leaf(tubeShape(shaft, 0, gap), "steel", colors.metal, 0.45, 1, drawings?.["drum-shaft"]));
  joins.drum = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "drumMount"), AutoMovieArchetypePart.ref("drum", "root"), "endless");
  joins["drum-drum"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("drum", "solid-drum"), AutoMovieArchetypePart.ref("drum-drum", "origin"));
  joins["drum-back"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("drum", "solid-back"), AutoMovieArchetypePart.ref("drum-back", "origin"));
  joins["drum-shaft"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("drum", "solid-shaft"), AutoMovieArchetypePart.ref("drum-shaft", "origin"));
  controls.drum = { joint: "drum" };

  // Program dial
  const dialX: M = diff(x, dial.inset);
  const dialY: M = diff(height, mul([0.5, panel]));
  const dialFaceZ: M = sum([front, dial.length]);
  const dialFaceSite = AutoMovieArchetypeContact.round({ radius: dial.radius, frame: place([dialX, dialY, dialFaceZ], [0, 0, 1], [0, 1, 0]) });
  uses.dial = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      {
        root: { frame: place([dialX, dialY, dialFaceZ], [0, 0, 1], [0, 1, 0]), accepts: "base" },
        "solid-knob": { frame: place([dialX, dialY, front], [0, 0, 1]), accepts: "support" },
        "solid-mark": {
          frame: place([
            dialX,
            sum([dialY, mul([diff(1, mul([0.5, dial.mark.height])), dial.radius])]),
            sum([dialFaceZ, mul([0.5, dial.mark.depth])]),
          ]),
          accepts: "support",
        },
        dialFace: { frame: dialFaceSite.frame, accepts: "support" },
      },
      { dialFace: dialFaceSite },
    ),
  );
  uses["dial-knob"] = AutoMovieArchetypePart.use(leaf(tubeShape(dial.radius, 0, dial.length), "abs", colors.metal, 0.5, 0.04, drawings?.["dial-knob"]));
  uses["dial-mark"] = AutoMovieArchetypePart.use(leaf({ type: "box", width: mul([dial.mark.width, dial.radius]), height: mul([dial.mark.height, dial.radius]), depth: dial.mark.depth }, "abs", colors.dark, 0.5, 0.001, drawings?.["dial-mark"]));
  joins.dial = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "dialMount"), AutoMovieArchetypePart.ref("dial", "root"), [-dial.turn, dial.turn]);
  joins["dial-knob"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("dial", "solid-knob"), AutoMovieArchetypePart.ref("dial-knob", "origin"));
  joins["dial-mark"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("dial", "solid-mark"), AutoMovieArchetypePart.ref("dial-mark", "origin"));
  controls.dial = { joint: "dial" };
  exportedPorts.dialFace = AutoMovieArchetypePart.ref("dial", "dialFace");
  exportedSites.dialFace = AutoMovieArchetypePart.ref("dial", "dialFace");

  const limit = (unit: "m" | "kg", reason: string) =>
    AutoMovieArchetypeDraw.limitRange<Dimension>(unit, 0, null, reason, { open: "minimum", ...(specimen ? { required: true } : {}) });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "washingMachine",
      units: WASHER_DRAW_UNITS,
      ...(specimen ? {} : { bands: WASHER_BANDS, unseeded: "midpoint" as const }),
      fixed,
      laws: {
        drumHalfAngle: ratio<Dimension>(180, DRUM_SIDES),
        drumShell: sum<Dimension>([{ dimension: "drumFlat" }, sheet]),
        drumCorner: { type: "incline", projection: "drumShell", angle: "drumHalfAngle", axis: "along" },
        lipOuter: { type: "distance", offsets: ["lipRadius", "lipRadius"] },
      },
      limits: {
        height: limit("m", "Washing machine height."),
        width: limit("m", "Washing machine width."),
        depth: limit("m", "Washing machine depth."),
        door: limit("m", "Washing machine door diameter."),
        drumFlat: limit("m", "Washing machine drum flat radius."),
        drumDepth: limit("m", "Washing machine drum depth."),
        lipRadius: limit("m", "Washing machine lip radius."),
        mass: limit("kg", "Washing machine mass."),
      },
    }),
    uses,
    joins,
    ports: exportedPorts,
    sites: exportedSites,
    controls,
    totalKg: mass,
  });
}
