import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartLight,
  IAutoMoviePartOutput,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { ICarBuild, ICarLenses } from "./types";
import { SEATBELT_TONGUE_REF } from "./carConstants";

export type E = IAutoMovieModelDeclaration.IExpression<string>;
export type Pt = readonly [E, E, E];
export type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
export type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
export type Matter = AutoMovieArchetypeMatter.Matter;

export const sum = (...terms: readonly E[]): E =>
  terms.length === 0 ? 0 : terms.length === 1 ? terms[0]! : AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
export const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
export const prod = (...factors: readonly E[]): E =>
  factors.length === 0 ? 1 : factors.length === 1 ? factors[0]! : AutoMovieArchetypeMeasure.product([factors[0]!, factors[1]!, ...factors.slice(2)]);
export const div = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);
export const neg = (a: E): E => AutoMovieArchetypeMeasure.product([-1, a]);
export const half = (a: E): E => AutoMovieArchetypeMeasure.product([0.5, a]);

const AXES: Readonly<Record<"+x" | "-x" | "+y" | "-y" | "+z" | "-z", readonly [number, number, number]>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

export function facingFrame(
  xyz: Pt,
  out: keyof typeof AXES,
  along?: keyof typeof AXES,
): Frame {
  return AutoMovieArchetypeLocalFrame.facing(xyz, AXES[out], along === undefined ? undefined : AXES[along]);
}

export function tiltedFrame(xyz: Pt, axis: "x" | "y" | "z", degrees: E): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, [{ axis, degrees }]);
}

export function identityFrame(xyz: Pt = [0, 0, 0]): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, []);
}

export function mkPort(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(frame, accepts);
}

export function sharedMatter(kind: AutoMovieArchetypeMatter.Kind, color: string, extra?: Partial<Matter>): Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color, ...extra };
}

export const CLEAR_GLASS: Partial<Matter> = { opacity: 0.3, roughness: 0.08 };

/** Create a leaf with an identity base port and optional sites/drawing. */
export function leafOf(
  shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
  matter: Matter,
  options?: {
    readonly baseFrame?: Frame;
    readonly sites?: Readonly<Record<string, Site>>;
    readonly ports?: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  },
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { ...matter, shape },
    ports: {
      base: mkPort(options?.baseFrame ?? identityFrame()),
      ...(options?.ports ?? {}),
    },
    ...(options?.sites === undefined ? {} : { sites: options.sites }),
    ...(options?.drawing === undefined ? {} : { drawing: options.drawing }),
  });
}

export function boxAt(
  size: readonly [E, E, E],
  center: Pt,
  matter: Matter,
  options?: {
    readonly frame?: Frame;
    readonly sites?: Readonly<Record<string, Site>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  },
): IAutoMoviePartLeaf {
  const [width, height, depth] = size;
  const f = options?.frame ?? identityFrame(center);
  return leafOf({ type: "box", width, height, depth }, matter, {
    baseFrame: { ...f, xyz: [0, 0, 0] },
    sites: options?.sites,
    drawing: options?.drawing,
  });
}

export function blockBetween(
  lo: Pt,
  hi: Pt,
  matter: Matter,
  drawing?: IAutoMoviePartLeaf["drawing"],
): { readonly leaf: IAutoMoviePartLeaf; readonly center: Pt } {
  const width = diff(hi[0], lo[0]);
  const height = diff(hi[1], lo[1]);
  const depth = diff(hi[2], lo[2]);
  const center: Pt = [half(sum(lo[0], hi[0])), half(sum(lo[1], hi[1])), half(sum(lo[2], hi[2]))];
  return {
    center,
    leaf: leafOf({ type: "box", width, height, depth }, matter, { drawing }),
  };
}

function anchorOf(pt: Pt): IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelAnchor, string> {
  return { part: null, offset: { x: pt[0], y: pt[1], z: pt[2] } };
}

export function tubeLeaf(
  outer: E,
  inner: E,
  length: E,
  matter: Matter,
  options?: {
    readonly sites?: Readonly<Record<string, Site>>;
    readonly ports?: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  },
): IAutoMoviePartLeaf {
  const halfLen = half(length);
  return leafOf(
    {
      type: "tube",
      stations: [
        { y: neg(halfLen), outer, inner },
        { y: halfLen, outer, inner },
      ],
    },
    matter,
    options,
  );
}

export function barBetween(
  from: Pt,
  to: Pt,
  outer: E,
  matter: Matter,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return leafOf(
    { type: "strut", from: anchorOf(from), to: anchorOf(to), radius: outer },
    matter,
    { drawing },
  );
}

export interface ICarScene {
  readonly uses: Record<string, IAutoMoviePartUse>;
  readonly joins: Record<string, IAutoMoviePartAssembly["joins"][string]>;
  readonly controls: Record<string, IAutoMoviePartAssembly.Control>;
  readonly sites: Record<string, IAutoMoviePartAssembly.IRef>;
  readonly ports: Record<string, IAutoMoviePartAssembly.IRef>;
  readonly bands: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartBand, string>>;
  readonly channels: IAutoMovieModelDeclaration.IBind<IAutoMovieRigChannel, string>[];
  readonly couplings: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelCoupling, string>[];
  readonly lights: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLight, string>>;
  readonly outputs: IAutoMoviePartOutput[];
  readonly drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined;
  readonly framePorts: Record<string, Record<string, IAutoMoviePartPort>>;
  readonly frameSites: Record<string, Record<string, Site>>;
}

export function createCarScene(drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>): ICarScene {
  return {
    uses: {},
    joins: {},
    controls: {},
    sites: {},
    ports: {},
    bands: {},
    channels: [],
    couplings: [],
    lights: {},
    outputs: [],
    drawings,
    framePorts: { body: { base: mkPort(identityFrame(), "both") } },
    frameSites: { body: {} },
  };
}

export function addBodySite(scene: ICarScene, id: string, site: Site): void {
  scene.frameSites.body![id] = site;
  scene.sites[id] = AutoMovieArchetypePart.ref("body", id);
}

export function addFixedLeaf(
  scene: ICarScene,
  onFrame: string,
  name: string,
  frame: Frame,
  leaf: IAutoMoviePartLeaf,
  drawingKey?: string,
): string {
  const portName = `m_${name}`;
  const fp = (scene.framePorts[onFrame] ??= { base: mkPort(identityFrame(), "both") });
  fp[portName] = mkPort(frame, "support");
  const drawn = drawingKey !== undefined ? scene.drawings?.[drawingKey] : undefined;
  scene.uses[name] = AutoMovieArchetypePart.use(
    drawn === undefined ? leaf : { ...leaf, drawing: drawn },
  );
  scene.joins[name] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref(onFrame, portName),
    AutoMovieArchetypePart.ref(name, "base"),
  );
  return name;
}

export function addMovingFrame(
  scene: ICarScene,
  onFrame: string,
  name: string,
  jointType: "hinge" | "slide",
  frame: Frame,
  range: readonly [E, E] | "endless",
  options?: {
    readonly home?: E;
    readonly drive?: "follower";
    readonly publishControl?: boolean;
    readonly controlWhen?: IAutoMovieModelDeclaration.IOccurrence["when"];
    readonly joinWhen?: IAutoMovieModelDeclaration.IOccurrence["when"];
  },
): string {
  const fp = (scene.framePorts[onFrame] ??= { base: mkPort(identityFrame(), "both") });
  const parentPort = `j_${name}`;
  fp[parentPort] = mkPort(frame, "support");
  scene.framePorts[name] ??= { base: mkPort(identityFrame(), "base") };
  scene.frameSites[name] ??= {};
  const from = AutoMovieArchetypePart.ref(onFrame, parentPort);
  const to = AutoMovieArchetypePart.ref(name, "base");
  const axisOptions = {
    home: options?.home ?? 0,
    ...(options?.drive === undefined ? {} : { drive: options.drive }),
    ...(options?.joinWhen === undefined ? {} : { when: options.joinWhen }),
  };
  scene.joins[name] = jointType === "hinge"
    ? AutoMovieArchetypePart.hinge(from, to, range, axisOptions)
    : AutoMovieArchetypePart.slide(from, to, range as Exclude<typeof range, "endless">, axisOptions);
  if (options?.publishControl !== false) {
    scene.controls[name] = {
      joint: name,
      ...(options?.controlWhen === undefined ? {} : { when: options.controlWhen }),
    };
  }
  return name;
}

export function addMemberSite(scene: ICarScene, member: string, id: string, site: Site): void {
  (scene.frameSites[member] ??= {})[id] = site;
  scene.sites[id] = AutoMovieArchetypePart.ref(member, id);
}

export function addMemberPort(scene: ICarScene, member: string, id: string, frame: Frame): IAutoMoviePartRef {
  const fp = (scene.framePorts[member] ??= { base: mkPort(identityFrame(), "base") });
  fp[id] = mkPort(frame, "both");
  const r = AutoMovieArchetypePart.ref(member, id);
  scene.ports[id] = r;
  return r;
}

export function addReleaseChannel(scene: ICarScene, id: string): void {
  scene.channels.push(AutoMovieArchetypeCoupling.release(id));
}

const WARM_BEAM: ICarLenses.Rgb = { r: 1, g: 0.95, b: 0.85 };
const LAMP_CHANNELS = ["headlamps", "tailLamps", "brakeLamps", "indicatorLeft", "indicatorRight"] as const;

export function addVehicleLamps(
  scene: ICarScene,
  spec: ICarBuild["lamps"],
  halfW: E,
  frontZ: E,
  rearZ: E,
  bonnetY: E,
  beltY: E,
  bumperTop: E,
): void {
  const { margin, proud, head: headLamp, front: frontInd, rear: rearLamp, beam, lenses } = spec;
  const glow: IAutoMovieColor = { ...(beam.color ?? WARM_BEAM), a: null, hex: null };
  const finishOf = (unlit: ICarLenses.Rgb, lit: ICarLenses.Rgb): Matter => ({
    ...AutoMovieArchetypeMatter.shared("abs"),
    baseColor: { ...unlit, a: null, hex: null },
    roughness: lenses.roughness,
    emissive: { ...lit, a: null, hex: null },
  });
  const headMatter = finishOf(lenses.head, beam.color ?? WARM_BEAM);
  const tailMatter = finishOf(lenses.tail.unlit, lenses.tail.lit);
  const indMatter = finishOf(lenses.indicator.unlit, lenses.indicator.lit);

  const lampRoom = diff(bonnetY, bumperTop);
  const noseY = sum(bumperTop, half(lampRoom));
  const headH = prod(headLamp.height, lampRoom);
  const frontLensZ = sum(frontZ, half(proud));
  const frontBeamZ = sum(frontZ, proud);
  const rearLensZ = diff(rearZ, half(proud));
  const rearTailY = diff(beltY, sum(rearLamp.below, half(rearLamp.height)));
  const rearIndY = diff(beltY, sum(rearLamp.below, rearLamp.height, half(rearLamp.indicator)));
  const headX = (sign: 1 | -1): E => prod(sign, diff(halfW, sum(margin, frontInd, half(headLamp.width))));
  const frontIndX = (sign: 1 | -1): E => prod(sign, diff(halfW, sum(margin, half(frontInd))));
  const rearLampX = (sign: 1 | -1): E => prod(sign, diff(halfW, sum(margin, half(rearLamp.width))));

  for (const id of LAMP_CHANNELS) {
    scene.channels.push(AutoMovieArchetypeCoupling.channel({
      id,
      unit: "share",
      range: { least: 0, most: 1 },
      rest: 0,
    }));
  }

  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    const headName = `headlamp${side}`;
    const frontIndName = `frontIndicator${side}`;
    const tailName = `tailLamp${side}`;
    const rearIndName = `rearIndicator${side}`;
    addFixedLeaf(scene, "body", headName, identityFrame([headX(sign), noseY, frontLensZ]), leafOf({ type: "box", width: headLamp.width, height: headH, depth: proud }, headMatter), `body-${headName}`);
    addFixedLeaf(scene, "body", frontIndName, identityFrame([frontIndX(sign), noseY, frontLensZ]), leafOf({ type: "box", width: frontInd, height: headH, depth: proud }, indMatter), `body-${frontIndName}`);
    addFixedLeaf(scene, "body", tailName, identityFrame([rearLampX(sign), rearTailY, rearLensZ]), leafOf({ type: "box", width: rearLamp.width, height: rearLamp.height, depth: proud }, tailMatter), `body-${tailName}`);
    addFixedLeaf(scene, "body", rearIndName, identityFrame([rearLampX(sign), rearIndY, rearLensZ]), leafOf({ type: "box", width: rearLamp.width, height: rearLamp.indicator, depth: proud }, indMatter), `body-${rearIndName}`);

    const lightPort = `lamp_${headName}`;
    scene.framePorts.body![lightPort] = mkPort(facingFrame([headX(sign), noseY, frontBeamZ], "+z", "+x"), "support");
    scene.lights[headName] = {
      type: "spot",
      at: AutoMovieArchetypePart.ref("body", lightPort),
      color: glow,
      intensity: beam.intensity,
      range: beam.range,
      coneAngle: beam.cone,
      innerConeAngle: beam.full,
    };
    scene.outputs.push(
      { channel: "headlamps", to: { type: "look", part: headName, property: "emission" }, factor: 1, rest: 0 },
      { channel: "headlamps", to: { type: "light", light: headName, property: "emission" }, factor: 1, rest: 0 },
      { channel: "tailLamps", to: { type: "look", part: tailName, property: "emission" }, factor: lenses.share.tail, rest: 0 },
      { channel: "brakeLamps", to: { type: "look", part: tailName, property: "emission" }, factor: lenses.share.brake, rest: 0 },
      { channel: side === "Left" ? "indicatorLeft" : "indicatorRight", to: { type: "look", part: frontIndName, property: "emission" }, factor: 1, rest: 0 },
      { channel: side === "Left" ? "indicatorLeft" : "indicatorRight", to: { type: "look", part: rearIndName, property: "emission" }, factor: 1, rest: 0 },
    );
  }
}

export function fitCarConsole(
  scene: ICarScene,
  build: ICarBuild,
  paint: Readonly<Record<"trim" | "metal", string>>,
  sizes: {
    readonly gearSwing: E;
    readonly parkingSwing: E;
    readonly buttonPress: E;
    readonly brakeLength: E;
    readonly brakeRise: E;
    readonly brakeRun: E;
  },
  brake: "lever" | "button",
  floorY: E,
  seatZ: E,
): void {
  const { console: stand, gear, parking } = build;
  const trim = sharedMatter("abs", paint.trim);
  const metal = sharedMatter("steel", paint.metal);
  const topY = sum(floorY, stand.height);
  const consoleZ = sum(seatZ, stand.ahead);
  addFixedLeaf(
    scene,
    "body",
    "console",
    identityFrame([0, diff(topY, half(stand.height)), consoleZ]),
    leafOf({ type: "box", width: stand.width, height: stand.height, depth: stand.length }, trim),
    "body-console",
  );

  const gearZ = sum(consoleZ, gear.ahead);
  addMovingFrame(scene, "body", "gearSelector", "hinge", facingFrame([0, topY, gearZ], "+x", "+y"), [neg(sizes.gearSwing), sizes.gearSwing]);
  addFixedLeaf(
    scene,
    "gearSelector",
    "gearLever",
    identityFrame([0, half(gear.height), 0]),
    leafOf({ type: "tube", stations: [{ y: 0, outer: gear.radius, inner: 0 }, { y: gear.height, outer: gear.radius, inner: 0 }] }, metal),
    "gearSelector-lever",
  );
  addFixedLeaf(
    scene,
    "gearSelector",
    "gearKnob",
    identityFrame([0, sum(gear.height, half(gear.knobLength)), 0]),
    leafOf(
      { type: "tube", stations: [{ y: 0, outer: gear.knob, inner: 0 }, { y: gear.knobLength, outer: gear.knob, inner: 0 }] },
      trim,
      {
        sites: {
          gearKnob: AutoMovieArchetypeContact.round({ frame: facingFrame([0, half(gear.knobLength), 0], "+y"), radius: gear.knob }),
        },
      },
    ),
    "gearSelector-knob",
  );
  scene.sites.gearKnob = AutoMovieArchetypePart.ref("gearKnob", "gearKnob");

  const pivotX = parking.beside;
  const pivotZ = diff(consoleZ, parking.behind);
  if (brake === "button") {
    const [width, height, depth] = parking.button;
    const faceY = sum(topY, sum(sizes.buttonPress, height));
    addMovingFrame(scene, "body", "parkingBrakeButton", "slide", facingFrame([pivotX, faceY, pivotZ], "-y"), [0, sizes.buttonPress]);
    addFixedLeaf(
      scene,
      "parkingBrakeButton",
      "parkingBrakeButtonCap",
      identityFrame([0, half(height), 0]),
      leafOf(
        { type: "box", width, height, depth },
        metal,
        {
          sites: {
            parkingBrakeButtonFace: AutoMovieArchetypeContact.pad({ frame: facingFrame([0, neg(half(height)), 0], "-y"), width, depth }),
          },
        },
      ),
      "parkingBrakeButton-cap",
    );
    scene.sites.parkingBrakeButtonFace = AutoMovieArchetypePart.ref("parkingBrakeButtonCap", "parkingBrakeButtonFace");
    return;
  }

  const brakeFrame = AutoMovieArchetypeLocalFrame.facing([pivotX, topY, pivotZ], [0, sizes.brakeRise, sizes.brakeRun], [1, 0, 0]);
  addMovingFrame(scene, "body", "parkingBrake", "hinge", brakeFrame, [0, sizes.parkingSwing]);
  const shaft = prod(parking.sleeveStart, sizes.brakeLength);
  const sleeve = prod(diff(1, parking.sleeveStart), sizes.brakeLength);
  addFixedLeaf(
    scene,
    "parkingBrake",
    "parkingBrakeLever",
    identityFrame([0, half(shaft), 0]),
    leafOf({ type: "tube", stations: [{ y: 0, outer: parking.radius, inner: 0 }, { y: shaft, outer: parking.radius, inner: 0 }] }, metal),
    "parkingBrake-lever",
  );
  addFixedLeaf(
    scene,
    "parkingBrake",
    "parkingBrakeSleeve",
    identityFrame([0, sum(shaft, half(sleeve)), 0]),
    leafOf(
      { type: "tube", stations: [{ y: 0, outer: parking.sleeve, inner: 0 }, { y: sleeve, outer: parking.sleeve, inner: 0 }] },
      sharedMatter("rubber", paint.trim),
      {
        sites: {
          parkingBrakeGrip: AutoMovieArchetypeContact.grip({
            frame: facingFrame([0, 0, 0], "-z", "+y"),
            length: parking.grip,
            radius: parking.sleeve,
          }),
        },
      },
    ),
    "parkingBrake-sleeve",
  );
  scene.sites.parkingBrakeGrip = AutoMovieArchetypePart.ref("parkingBrakeSleeve", "parkingBrakeGrip");
}

export function fitCarBelt(
  scene: ICarScene,
  held: ICarBuild["belt"],
  paint: Readonly<Record<"trim" | "metal" | "buckleButtons", string>>,
  seat: {
    readonly name: string;
    readonly side: 1 | -1;
    readonly floor: Pt;
    readonly stalk: Pt;
    readonly buckle: Pt;
  },
): void {
  const { reel, lower, guide, buckle, button, fit } = held;
  const name = `${seat.name}Seatbelt`;
  const [x, y, z] = seat.floor;
  const [bx, by, bz] = seat.buckle;
  const inward = seat.side === 1 ? "-x" : "+x";
  const trim = sharedMatter("abs", paint.trim);
  const metal = sharedMatter("steel", paint.metal);
  const guideY = sum(y, held.guideHeight);
  const lowerZ = sum(z, half(sum(reel[2], lower[2])));

  addFixedLeaf(scene, "body", `${name}Reel`, identityFrame([x, sum(y, half(reel[1])), z]), leafOf({ type: "box", width: reel[0], height: reel[1], depth: reel[2] }, trim), `body-${name}Reel`);
  addFixedLeaf(scene, "body", `${name}Lower`, identityFrame([x, sum(y, half(lower[1])), lowerZ]), leafOf({ type: "box", width: lower[0], height: lower[1], depth: lower[2] }, metal), `body-${name}Lower`);
  addFixedLeaf(scene, "body", `${name}Guide`, identityFrame([x, guideY, z]), leafOf({ type: "box", width: guide[0], height: guide[1], depth: guide[2] }, trim), `body-${name}Guide`);

  addBodySite(scene, `${name}LowerAnchor`, AutoMovieArchetypeContact.point({ frame: facingFrame([x, sum(y, lower[1]), lowerZ], inward, "+y") }));
  addBodySite(scene, `${name}Anchor`, AutoMovieArchetypeContact.point({ frame: facingFrame([diff(x, prod(seat.side, 0.5, guide[0])), guideY, z], inward, "+y") }));
  addBodySite(scene, `${name}Tongue`, AutoMovieArchetypeContact.point({ frame: facingFrame([x, diff(guideY, held.rest), z], inward, "+y") }));

  const slot = (center: number, width: E, depth: E) => [
    { x: diff(center, half(width)), y: neg(half(depth)) },
    { x: sum(center, half(width)), y: neg(half(depth)) },
    { x: sum(center, half(width)), y: half(depth) },
    { x: diff(center, half(width)), y: half(depth) },
  ];
  const top = sum(by, buckle.height);
  addFixedLeaf(scene, "body", `${name}Stalk`, identityFrame(), barBetween(seat.stalk, seat.buckle, held.stalk, metal), `body-${name}Stalk`);
  addFixedLeaf(
    scene,
    "body",
    `${name}Housing`,
    facingFrame([bx, sum(by, half(buckle.height)), bz], "-z"),
    leafOf(
      {
        type: "extrusion",
        outer: slot(0, buckle.width, buckle.depth),
        holes: [
          slot(0, sum(SEATBELT_TONGUE_REF.thickness, prod(2, fit)), sum(SEATBELT_TONGUE_REF.bladeWidth, prod(2, fit))),
          slot(button.x, sum(button.width, prod(2, fit)), sum(button.depth, prod(2, fit))),
        ],
        depth: buckle.height,
      },
      trim,
    ),
    `body-${name}Housing`,
  );
  addBodySite(scene, `${name}Buckle`, AutoMovieArchetypeContact.point({ frame: facingFrame([bx, top, bz], "+y") }));

  const release = `${name}Release`;
  const pressPt: Pt = [sum(bx, button.x), sum(top, button.press), bz];
  addMovingFrame(scene, "body", release, "slide", facingFrame(pressPt, "-y"), [0, button.press]);
  addFixedLeaf(
    scene,
    release,
    `${release}Button`,
    identityFrame([0, half(button.height), 0]),
    leafOf(
      { type: "box", width: button.width, height: button.height, depth: button.depth },
      sharedMatter("abs", paint.buckleButtons),
      {
        sites: {
          [release]: AutoMovieArchetypeContact.pad({ frame: facingFrame([0, neg(half(button.height)), 0], "-y"), width: button.width, depth: button.depth }),
        },
      },
    ),
    `${release}-button`,
  );
  scene.sites[release] = AutoMovieArchetypePart.ref(`${release}Button`, release);
}

export function fitCarMirror(
  scene: ICarScene,
  onFrame: string,
  prefix: string,
  siteName: string,
  mirror: ICarBuild["mirror"] | ICarBuild["doorMirror"],
  center: Pt,
  housingColor: string,
  glassColor: string,
): void {
  const { housing, width, height, glass } = mirror;
  addFixedLeaf(
    scene,
    onFrame,
    `${prefix}Housing`,
    identityFrame(center),
    leafOf({ type: "box", width: housing[0], height: housing[1], depth: housing[2] }, sharedMatter("abs", housingColor)),
  );
  addFixedLeaf(
    scene,
    onFrame,
    `${prefix}Glass`,
    identityFrame([center[0], center[1], diff(center[2], half(housing[2]))]),
    leafOf(
      { type: "box", width, height, depth: glass },
      sharedMatter("glass", glassColor),
      {
        sites: {
          [siteName]: AutoMovieArchetypeContact.pad({ frame: facingFrame([0, 0, neg(half(glass))], "-z", "-x"), width, depth: height }),
        },
      },
    ),
  );
  scene.sites[siteName] = AutoMovieArchetypePart.ref(`${prefix}Glass`, siteName);
}
