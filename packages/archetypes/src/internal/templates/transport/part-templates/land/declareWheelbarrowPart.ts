import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWheelbarrow } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelbarrow";
import { CART_BANDS } from "../../wheeled-carriages/CART_BANDS";
import { CART_BARROW_CONSTRAINTS } from "../../wheeled-carriages/CART_BARROW_CONSTRAINTS";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_REFERENCE } from "../../wheeled-carriages/CART_REFERENCE";
import { middled } from "../mechanism/middled";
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

/**
 * Declare a barrow whose tray opens upward over one front wheel and two legs, pushed toward `+Z` by
 * the two handles at its back.
 */
export function declareWheelbarrowPart(
  params: AutoMovieArchetypeWheelbarrow.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors, drawings, ...stated } = params;
  const paint: CartPaint = { ...CART_COLORS, ...colors };
  const defaults = sized<CartName>(
    { ...CART_REFERENCE.wheelbarrow, ...middled(CART_BANDS.wheelbarrow) },
    stated,
  );
  const bindings: Record<string, E> = {};
  for (const [k, v] of Object.entries(defaults)) {
    if (v !== undefined) bindings[k] = v;
  }
  const draw = AutoMovieArchetypeDraw.draw<CartName>({
    family: "wheelbarrow",
    units: CART_PART_UNITS,
    constraints: CART_BARROW_CONSTRAINTS,
    unseeded: "midpoint",
  });
  const inner = buildBarrow(paint, drawings);
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("drawn", "base"),
      leftGrip: AutoMovieArchetypePart.ref("drawn", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("drawn", "rightGrip"),
      load: AutoMovieArchetypePart.ref("drawn", "load"),
      wheelSpinMark: AutoMovieArchetypePart.ref("drawn", "wheelSpinMark"),
    },
    sites: {
      leftGrip: AutoMovieArchetypePart.ref("drawn", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("drawn", "rightGrip"),
      load: AutoMovieArchetypePart.ref("drawn", "load"),
    },
    controls: { wheelSpin: AutoMovieArchetypePart.ref("drawn", "wheelSpin") },
    bands: { wheelSpinRoad: AutoMovieArchetypePart.ref("drawn", "wheelSpinRoad") },
  });
}

function buildBarrow(
  paint: CartPaint,
  drawings: AutoMovieArchetypeWheelbarrow.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const S = CART_SIZE;
  const { trayHeight, sheet, frameTube, handleHeight, gripLength, trayFloorWidth } = S;
  const wheel: E = half(S.wheelDiameter);
  const tube: E = half(frameTube);
  const back: E = prod(-0.5, S.length);
  const axle: E = diff(half(S.length), wheel);
  const floorFront: E = diff(axle, S.trayBehind);
  const floorBack: E = diff(floorFront, S.trayFloorLength);
  const floorTop: E = sum(trayHeight, sheet);
  const brim: E = sum(trayHeight, S.trayDepth);
  const mouth: E = sum(floorFront, S.trayNose);
  const tail: E = diff(mouth, S.trayLength);
  const bend: E = diff(floorBack, frameTube);
  const deck: E = diff(trayHeight, tube);
  const beside: E = sum(half(S.wheelWidth), S.wheelRoom, tube);
  const spread: E = half(S.frameWidth);
  const grip: E = half(S.gripDiameter);

  const ring = (y: E, x: E, from: E, to: E) => [
    { x: neg(x), y, z: from },
    { x, y, z: from },
    { x, y, z: to },
    { x: neg(x), y, z: to },
  ];
  const walls = (inset: E) => [
    ring(trayHeight, diff(half(trayFloorWidth), inset), sum(floorBack, inset), diff(floorFront, inset)),
    ring(brim, diff(half(S.width), inset), sum(tail, inset), diff(mouth, inset)),
  ];

  const steel = { ...AutoMovieArchetypeMatter.shared("steel"), color: paint.steel, weight: { type: "allocated" as const } };
  const trayMatter = { ...AutoMovieArchetypeMatter.shared("steel"), color: paint.tray, weight: { type: "allocated" as const } };
  const rubber = { ...AutoMovieArchetypeMatter.shared("rubber"), color: paint.rubber, weight: { type: "allocated" as const } };

  const uses: Record<string, import("@automovie/interface").IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
  };

  const addBody = (key: string, shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>, matter: typeof steel, at: Pt = [0, 0, 0], turn = idFrame(at)) => {
    const id = `body-${key}`;
    bodyPorts[id] = AutoMovieArchetypeLocalFrame.port(turn, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", id), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const rodShape = (from: Pt, to: Pt): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> => ({
    type: "strut",
    from: anchor(from),
    to: anchor(to),
    radius: tube,
  });

  addBody("tray", { type: "box", width: trayFloorWidth, height: sheet, depth: S.trayFloorLength }, trayMatter, [0, sum(trayHeight, half(sheet)), half(sum(floorBack, floorFront))]);
  addBody("trayWalls", { type: "loft", closed: true, outer: walls(0), inner: walls(sheet) }, trayMatter);
  addBody("axle", { type: "tube", stations: [{ y: 0, outer: tube, inner: 0 }, { y: prod(2, beside), outer: tube, inner: 0 }] }, steel, [neg(beside), wheel, axle], AutoMovieArchetypeLocalFrame.facing([neg(beside), wheel, axle], [1, 0, 0], [0, 0, 1]));

  for (const [name, sign] of [["Left", 1], ["Right", -1]] as const) {
    const knee: Pt = [prod(sign, spread), deck, bend];
    const nose: Pt = [prod(sign, beside), wheel, axle];
    const hand: E = prod(0.5, sign, S.handleSpacing);
    addBody(`rail${name}`, rodShape(nose, knee), steel);
    addBody(`handle${name}`, rodShape(knee, [hand, handleHeight, sum(back, gripLength)]), steel);
    addBody(`grip${name}`, { type: "tube", stations: [{ y: 0, outer: grip, inner: 0 }, { y: gripLength, outer: grip, inner: 0 }] }, rubber, [hand, handleHeight, back], AutoMovieArchetypeLocalFrame.facing([hand, handleHeight, back], [0, 0, 1]));
    addBody(`leg${name}`, rodShape([prod(sign, spread), 0, bend], knee), steel);
    addBody(`stay${name}`, rodShape([prod(sign, spread), frameTube, bend], [prod(0.5, sign, sum(beside, spread)), half(sum(wheel, deck)), half(sum(axle, bend))]), steel);
    addBody(`brace${name}`, rodShape(nose, [prod(sign, beside), brim, mouth]), steel);
  }

  const leftGripFrame = AutoMovieArchetypeLocalFrame.facing([half(S.handleSpacing), handleHeight, sum(back, half(gripLength))], [0, 1, 0], [0, 0, 1]);
  const rightGripFrame = AutoMovieArchetypeLocalFrame.facing([prod(-0.5, S.handleSpacing), handleHeight, sum(back, half(gripLength))], [0, 1, 0], [0, 0, 1]);
  const loadFrame = AutoMovieArchetypeLocalFrame.facing([0, floorTop, half(sum(floorBack, floorFront))], [0, 1, 0]);
  const turn = AutoMovieArchetypeLocalFrame.facing([0, wheel, axle], [1, 0, 0], [0, 0, 1]);
  const near = AutoMovieArchetypeLocalFrame.facing([prod(-0.5, S.wheelWidth), wheel, axle], [1, 0, 0], [0, 0, 1]);
  const seat: E = diff(wheel, S.tyreDepth);

  bodyPorts.leftGrip = AutoMovieArchetypeLocalFrame.port(leftGripFrame, "both");
  bodyPorts.rightGrip = AutoMovieArchetypeLocalFrame.port(rightGripFrame, "both");
  bodyPorts.load = AutoMovieArchetypeLocalFrame.port(loadFrame, "both");
  bodyPorts.wheelPivot = AutoMovieArchetypeLocalFrame.port(turn, "support");

  uses.body = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(bodyPorts, {
      leftGrip: AutoMovieArchetypeContact.grip({ frame: leftGripFrame, length: gripLength, radius: grip }),
      rightGrip: AutoMovieArchetypeContact.grip({ frame: rightGripFrame, length: gripLength, radius: grip }),
      load: AutoMovieArchetypeContact.pad({ frame: loadFrame, width: diff(trayFloorWidth, prod(2, sheet)), depth: diff(S.trayFloorLength, prod(2, sheet)) }),
    }),
  );
  uses.wheelSpin = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame({
      root: AutoMovieArchetypeLocalFrame.port(turn, "base"),
      tyreMount: AutoMovieArchetypeLocalFrame.port(near, "support"),
      rimMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([prod(-0.5, S.rimWidth), wheel, axle], [1, 0, 0], [0, 0, 1]), "support"),
      wheelSpinMark: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, wheel, sum(axle, wheel)], [1, 0, 0], [0, 0, 1]), "both"),
    }),
  );
  uses["wheelSpin-tyre"] = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.shared("rubber"), color: paint.rubber, weight: { type: "allocated", share: 0.2 }, shape: { type: "tube", stations: [{ y: 0, outer: wheel, inner: seat }, { y: S.wheelWidth, outer: wheel, inner: seat }] } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      ...(drawings?.["wheelSpin-tyre"] === undefined ? {} : { drawing: drawings["wheelSpin-tyre"] }),
    }),
  );
  uses["wheelSpin-rim"] = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { ...steel, shape: { type: "tube", stations: [{ y: 0, outer: seat, inner: tube }, { y: S.rimWidth, outer: seat, inner: tube }] } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      ...(drawings?.["wheelSpin-rim"] === undefined ? {} : { drawing: drawings["wheelSpin-rim"] }),
    }),
  );
  joins.wheelSpin = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "wheelPivot"), AutoMovieArchetypePart.ref("wheelSpin", "root"), "endless");
  joins["wheelSpin-tyre"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("wheelSpin", "tyreMount"), AutoMovieArchetypePart.ref("wheelSpin-tyre", "origin"));
  joins["wheelSpin-rim"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("wheelSpin", "rimMount"), AutoMovieArchetypePart.ref("wheelSpin-rim", "origin"));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
      load: AutoMovieArchetypePart.ref("body", "load"),
      wheelSpinMark: AutoMovieArchetypePart.ref("wheelSpin", "wheelSpinMark"),
    },
    sites: {
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
      load: AutoMovieArchetypePart.ref("body", "load"),
    },
    controls: { wheelSpin: { joint: "wheelSpin" } },
    bands: {
      wheelSpinRoad: AutoMovieArchetypeBandRoll.of({
        at: AutoMovieArchetypePart.ref("wheelSpin", "tyreMount"),
        axis: { joint: "wheelSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheel,
        interval: [0, S.wheelWidth],
        material: "rubber",
      }),
    },
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "leftRightGrip", across: "x", pairs: [["leftGrip", "rightGrip"]] })],
    },
    totalKg: S.mass,
  });
}
