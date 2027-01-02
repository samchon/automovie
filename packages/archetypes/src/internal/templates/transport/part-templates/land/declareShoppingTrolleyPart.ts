import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeShoppingTrolley } from "../../../../../templates/vehicles/AutoMovieArchetypeShoppingTrolley";
import { figureOptions } from "../../authored-measures/figureOptions";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_MODELS } from "../../wheeled-carriages/CART_MODELS";
import { CART_REFERENCE } from "../../wheeled-carriages/CART_REFERENCE";
import { CART_TROLLEY_CONSTRAINTS } from "../../wheeled-carriages/CART_TROLLEY_CONSTRAINTS";
import { rodRow } from "../mechanism/rodRow";
import { sized } from "../mechanism/sized";
import { CART_PART_UNITS } from "./CART_PART_UNITS";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

const sum = (...t: readonly E[]): E =>
  t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

const CASTORS = [
  ["frontLeft", 1, 1],
  ["frontRight", -1, 1],
  ["rearLeft", 1, -1],
  ["rearRight", -1, -1],
] as const;

/**
 * Declare a basket of wire over a frame of tubes on four castors, with an arm on each side to the
 * one bar across its back by which it is pushed toward `+Z`.
 */
export function declareShoppingTrolleyPart(
  params: AutoMovieArchetypeShoppingTrolley.IPartParams = {},
): IAutoMoviePartAssembly {
  const { castor, rearCastors = "swivel", wires, colors, drawings, ...stated } = params;
  const paint: CartPaint = { ...CART_COLORS, ...colors };
  const defaults = sized<CartName>(CART_REFERENCE.trolley, stated);
  const bindings: Record<string, E> = {};
  for (const [k, v] of Object.entries(defaults)) {
    if (v !== undefined) bindings[k] = v;
  }
  const draw = AutoMovieArchetypeDraw.draw<CartName>({
    family: "trolley",
    units: CART_PART_UNITS,
    constraints: CART_TROLLEY_CONSTRAINTS,
    choices: {
      castor: AutoMovieArchetypeDraw.choice<CartName>({
        value: castor ?? "mm100",
        options: figureOptions<CartName>(CART_MODELS.castors.trolley),
      }),
      rearCastors: AutoMovieArchetypeDraw.choice<CartName>({
        value: rearCastors,
        options: { fixed: {}, swivel: {} },
      }),
    },
    unseeded: "midpoint",
  });
  const inner = buildTrolley(rearCastors === "swivel", wires ?? {}, paint, drawings);
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: Object.fromEntries(Object.keys(inner.ports ?? {}).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(Object.keys(inner.sites ?? {}).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(Object.keys(inner.controls ?? {}).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    bands: Object.fromEntries(Object.keys(inner.bands ?? {}).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
  });
}

function buildTrolley(
  free: boolean,
  wires: Partial<AutoMovieArchetypeShoppingTrolley.IWires>,
  paint: CartPaint,
  drawings: AutoMovieArchetypeShoppingTrolley.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const S = CART_SIZE;
  const { width, handleHeight, handleSpacing, castorSetback, wire, wirePitch } = S;
  const steel = { ...AutoMovieArchetypeMatter.shared("steel"), color: paint.steel, weight: { type: "allocated" as const } };
  const rubber = { ...AutoMovieArchetypeMatter.shared("rubber"), color: paint.rubber, weight: { type: "allocated" as const } };
  const grip: E = half(S.gripDiameter);
  const tube: E = half(S.frameTube);
  const front: E = half(S.length);
  const back: E = diff(S.rearGap, front);
  const side: E = half(width);
  const beside: E = diff(side, S.castorInset);
  const under: E = sum(S.wheelDiameter, S.castorRise);
  const deck: E = sum(under, tube);
  const rim: E = diff(handleHeight, sum(grip, S.rimDrop));
  const floor: E = diff(rim, S.basketDepth);
  const top: E = sum(floor, wire);
  const bar: E = diff(grip, front);

  const uses: Record<string, import("@automovie/interface").IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, AutoMovieArchetypeBandRoll.IInput> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };

  const addLeaf = (member: string, key: string, shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>, matter: AutoMovieArchetypeMatter.Matter, frame = idFrame()) => {
    const id = `${member}-${key}`;
    frames[member]![id] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, id), AutoMovieArchetypePart.ref(id, "origin"));
  };
  const rod = (member: string, key: string, from: Pt, to: Pt, radius: E = tube, matter = steel) =>
    addLeaf(member, key, { type: "strut", from: anchor(from), to: anchor(to), radius }, matter);
  const panel = (key: string, lo: Pt, hi: Pt, share: number) =>
    addLeaf(
      "body",
      key,
      { type: "box", width: diff(hi[0], lo[0]), height: diff(hi[1], lo[1]), depth: diff(hi[2], lo[2]) },
      { ...AutoMovieArchetypeMatter.shared("steel"), opacity: 0, weight: { type: "allocated", share } },
      idFrame([half(sum(lo[0], hi[0])), half(sum(lo[1], hi[1])), half(sum(lo[2], hi[2]))]),
    );

  panel("basketFloor", [neg(side), floor, back], [side, top, front], 0.3);
  panel("basketLeft", [diff(side, wire), top, back], [side, rim, front], 0.1);
  panel("basketRight", [neg(side), top, back], [diff(wire, side), rim, front], 0.1);
  panel("basketFront", [diff(wire, side), top, diff(front, wire)], [diff(side, wire), rim, front], 0.07);
  panel("basketBack", [diff(wire, side), top, back], [diff(side, wire), rim, sum(back, wire)], 0.07);

  rod("body", "railFront", [neg(beside), deck, diff(front, tube)], [beside, deck, diff(front, tube)]);
  rod("body", "railRear", [neg(beside), deck, sum(back, tube)], [beside, deck, sum(back, tube)]);
  addLeaf(
    "body",
    "handle",
    { type: "tube", stations: [{ y: 0, outer: grip, inner: 0 }, { y: handleSpacing, outer: grip, inner: 0 }] },
    { ...steel, color: paint.handle },
    AutoMovieArchetypeLocalFrame.facing([prod(-0.5, handleSpacing), handleHeight, bar], [1, 0, 0], [0, 0, 1]),
  );
  for (const [name, sign] of [["Left", 1], ["Right", -1]] as const) {
    const x = prod(sign, beside);
    rod("body", `rail${name}`, [x, deck, back], [x, deck, front]);
    rod("body", `upright${name}`, [x, deck, sum(back, tube)], [x, floor, sum(back, tube)]);
    rod("body", `arm${name}`, [prod(sign, diff(side, grip)), rim, back], [prod(sign, diff(half(handleSpacing), grip)), handleHeight, bar], grip);
  }

  for (const [name, sx, sz] of CASTORS) {
    const turns = sz === 1 || free;
    const x = prod(sx, beside);
    const z = sz === 1 ? diff(front, castorSetback) : sum(back, castorSetback);
    const radius = half(S.wheelDiameter);
    const legR = half(S.castorLeg);
    const hw = half(S.castorWidth);
    const forkBeside = sum(hw, S.castorLeg);
    const axleZ = diff(z, S.castorTrail);
    const crown = diff(under, sum(S.wheelDiameter, legR));
    const joined = diff(under, half(crown));
    const rollName = `${name}Spin`;
    const swivelName = `${name}Swivel`;
    const forkOwner = turns ? swivelName : "body";
    if (turns) {
      const sFrame = AutoMovieArchetypeLocalFrame.facing([x, under, z], [0, 1, 0], [0, 0, -1]);
      frames.body![`${swivelName}Pivot`] = AutoMovieArchetypeLocalFrame.port(sFrame, "support");
      frames[swivelName] = { root: AutoMovieArchetypeLocalFrame.port(sFrame, "base") };
      joins[swivelName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${swivelName}Pivot`), AutoMovieArchetypePart.ref(swivelName, "root"), "endless");
      controls[swivelName] = { joint: swivelName };
    }
    const fPrefix = turns ? "" : `${rollName}-`;
    addLeaf(forkOwner, `${fPrefix}crown`, { type: "tube", stations: [{ y: 0, outer: sum(forkBeside, legR), inner: 0 }, { y: crown, outer: sum(forkBeside, legR), inner: 0 }] }, steel, idFrame([x, diff(under, crown), z]));
    rod(forkOwner, `${fPrefix}pin`, [diff(x, forkBeside), radius, axleZ], [sum(x, forkBeside), radius, axleZ], legR, steel);
    rod(forkOwner, `${fPrefix}legLeft`, [sum(x, forkBeside), radius, axleZ], [sum(x, forkBeside), joined, z], legR, steel);
    rod(forkOwner, `${fPrefix}legRight`, [diff(x, forkBeside), radius, axleZ], [diff(x, forkBeside), joined, z], legR, steel);

    const wTurn = AutoMovieArchetypeLocalFrame.facing([x, radius, axleZ], [1, 0, 0], [0, 0, 1]);
    const nearTurn = AutoMovieArchetypeLocalFrame.facing([diff(x, hw), radius, axleZ], [1, 0, 0], [0, 0, 1]);
    frames[forkOwner]![`${rollName}Pivot`] = AutoMovieArchetypeLocalFrame.port(wTurn, "support");
    frames[rollName] = {
      root: AutoMovieArchetypeLocalFrame.port(wTurn, "base"),
      treadAt: AutoMovieArchetypeLocalFrame.port(nearTurn, "support"),
      [`${rollName}Mark`]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([x, radius, sum(axleZ, radius)], [1, 0, 0], [0, 0, 1]), "both"),
    };
    addLeaf(rollName, "tread", { type: "tube", stations: [{ y: 0, outer: radius, inner: legR }, { y: S.castorWidth, outer: radius, inner: legR }] }, rubber, nearTurn);
    joins[rollName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(forkOwner, `${rollName}Pivot`), AutoMovieArchetypePart.ref(rollName, "root"), "endless");
    controls[rollName] = { joint: rollName };
    pubPorts[`${rollName}Mark`] = AutoMovieArchetypePart.ref(rollName, `${rollName}Mark`);
    bands[`${rollName}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(rollName, "treadAt"),
      axis: { joint: rollName },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius,
      interval: [0, S.castorWidth],
      material: "rubber",
    });
  }

  // Drawn basket wires.
  const rWire = half(wire);
  const wLeft = diff(side, rWire);
  const wRight = neg(wLeft);
  const wRear = sum(back, rWire);
  const wFore = diff(front, rWire);
  const wLow = sum(floor, rWire);
  const wHigh = diff(rim, rWire);
  const bWidth = prod(2, side);
  const bLength = diff(front, back);
  const bRise = diff(rim, floor);
  const spans = { across: diff(bWidth, wire), along: diff(bLength, wire), up: diff(bRise, wire) };
  const rowOf = (name: "wiresAlong" | "wiresAcross" | "wiresUp", run: E, axis: keyof AutoMovieArchetypeShoppingTrolley.IWires, space: "between" | "start") => {
    const n = wires[axis];
    return rodRow({
      name, material: "steel", radius: rWire, length: run, span: spans[axis], pitch: wirePitch,
      count: n === undefined || space === "between" ? n : diff(n, 1),
      space, color: paint.wire, weight: { type: "drawing" }, drawing: drawings?.[`body-${name}`],
    });
  };
  const mountRow = (key: string, part: IAutoMoviePartAssembly, frame: ReturnType<typeof idFrame>) => {
    frames.body![`row-${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[key] = AutoMovieArchetypePart.use(part);
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `row-${key}`), AutoMovieArchetypePart.ref(key, "base"));
  };
  const sides = rowOf("wiresAlong", bLength, "up", "start");
  const ends = rowOf("wiresAcross", bWidth, "up", "start");
  const across = rowOf("wiresUp", bRise, "across", "start");
  const along = rowOf("wiresUp", bRise, "along", "start");
  const west = neg(side);
  mountRow("floorAlong", rowOf("wiresAlong", bLength, "across", "between"), AutoMovieArchetypeLocalFrame.facing([wRight, wLow, back], [0, 0, 1]));
  mountRow("floorAcross", rowOf("wiresAcross", bWidth, "along", "between"), AutoMovieArchetypeLocalFrame.facing([west, wLow, wRear], [1, 0, 0], [0, 0, 1]));
  mountRow("leftWires", sides, AutoMovieArchetypeLocalFrame.facing([wLeft, wHigh, back], [0, 0, 1], [0, -1, 0]));
  mountRow("rightWires", sides, AutoMovieArchetypeLocalFrame.facing([wRight, wHigh, back], [0, 0, 1], [0, -1, 0]));
  mountRow("frontWires", ends, AutoMovieArchetypeLocalFrame.facing([west, wHigh, wFore], [1, 0, 0], [0, -1, 0]));
  mountRow("rearWires", ends, AutoMovieArchetypeLocalFrame.facing([west, wHigh, wRear], [1, 0, 0], [0, -1, 0]));
  mountRow("rearUprights", across, idFrame([wRight, floor, wRear]));
  mountRow("leftUprights", along, AutoMovieArchetypeLocalFrame.facing([wLeft, floor, wRear], [0, 1, 0], [0, 0, 1]));
  mountRow("frontUprights", across, AutoMovieArchetypeLocalFrame.facing([wLeft, floor, wFore], [0, 1, 0], [-1, 0, 0]));
  mountRow("rightUprights", along, AutoMovieArchetypeLocalFrame.facing([wRight, floor, wFore], [0, 1, 0], [0, 0, -1]));

  const hold = (share: number, len: E) =>
    AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([prod(share, handleSpacing), handleHeight, bar], [0, 1, 0]),
      length: len,
      radius: grip,
    });
  const bodySites = {
    grip: hold(0, handleSpacing),
    leftGrip: hold(0.25, half(handleSpacing)),
    rightGrip: hold(-0.25, half(handleSpacing)),
    load: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([0, top, half(sum(front, back))], [0, 1, 0]),
      width: diff(width, prod(2, wire)),
      depth: diff(diff(front, back), prod(2, wire)),
    }),
  };
  for (const [k, s] of Object.entries(bodySites)) {
    frames.body![k] = AutoMovieArchetypeLocalFrame.port(s.frame, "both");
    pubPorts[k] = AutoMovieArchetypePart.ref("body", k);
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames.body!, bodySites));
  for (const m of Object.keys(frames)) {
    if (m !== "body") uses[m] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[m]!));
  }
  const swivels = (free ? ["front", "rear"] : ["front"]).map((end) => [`${end}LeftSwivel`, `${end}RightSwivel`] as const);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
      load: AutoMovieArchetypePart.ref("body", "load"),
    },
    controls,
    bands,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "leftRight",
          across: "x",
          pairs: [["frontLeftSpin", "frontRightSpin"], ["rearLeftSpin", "rearRightSpin"], ...swivels, ["leftGrip", "rightGrip"]],
          opposed: swivels.flat(),
        }),
      ],
    },
    totalKg: S.mass,
  });
}
