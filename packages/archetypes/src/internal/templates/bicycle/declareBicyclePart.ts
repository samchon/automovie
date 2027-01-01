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
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { BICYCLE_BUILD } from "./BICYCLE_BUILD";
import { BICYCLE_COLORS } from "./BICYCLE_COLORS";
import { BICYCLE_REFERENCE } from "./BICYCLE_REFERENCE";
import { BICYCLE_UNITS } from "./BICYCLE_UNITS";
import type { BicycleColored } from "./BicycleColored";
import type { BicycleDimension } from "./BicycleDimension";
import type { IBicycleBuild } from "./IBicycleBuild";
import type { IBicyclePartInput } from "./IBicyclePartInput";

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

const EASED_ROD: NonNullable<IAutoMoviePartLeaf["drawing"]> = {
  type: "finish",
  unit: "x",
  bodies: [{ form: { type: "turned", axis: "y", meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]] } }],
};

const MOULDED_BOX: NonNullable<IAutoMoviePartLeaf["drawing"]> = {
  type: "finish",
  unit: "shortest",
  bodies: [{ form: { type: "block", unit: "shortest", edge: 0.12 } }],
};

const CONTOURED_RING = (factor: number): NonNullable<IAutoMoviePartLeaf["drawing"]> => ({
  type: "finish",
  unit: "shortest",
  bodies: [{ form: { type: "block", unit: "shortest", edge: factor * 0.2 } }],
});

/**
 * Declare a road bicycle with steering fork/stem/handlebar, crank, counter-rotating level pedals,
 * spoked wheels (`wheel-front`/`wheel-rear`, rims, hubs, rolling bands), optional gears and mirror symmetry.
 */
export function declareBicyclePart(params: IBicyclePartInput = {}): IAutoMoviePartAssembly {
  const { build, drawings, colors: colorOverrides, gears = [], spokes = 28, ...stated } = params;
  const form: IBicycleBuild = { ...BICYCLE_BUILD, ...build };
  const colors: Readonly<Record<BicycleColored, string>> = { ...BICYCLE_COLORS, ...colorOverrides };
  const s = (k: BicycleDimension): E => stated[k] ?? BICYCLE_REFERENCE[k] ?? 0;

  const wheelDiameter = s("wheelDiameter");
  const headAngle = s("headAngle");
  const forkOffset = s("forkOffset");
  const bottomBracket = s("bottomBracket");
  const crankLen = s("crank");
  const stance = s("stance");
  const saddleHeight = s("saddleHeight");
  const seatAngle = s("seatAngle");
  const saddleWidth = s("saddleWidth");
  const saddleLength = s("saddleLength");
  const reach = s("reach");
  const stemLen = s("stem");
  const handlebarWidth = s("handlebarWidth");
  const gripDiameter = s("gripDiameter");
  const chainstay = s("chainstay");
  const pedalWidth = s("pedalWidth");
  const pedalDepth = s("pedalDepth");
  const mass = s("mass");
  const frameTube = s("frameTube");
  const frameWall = s("frameWall");
  const stayTube = s("stayTube");
  const tyreWidth = s("tyreWidth");
  const tyreDepth = s("tyreDepth");
  const tyreGap = s("tyreGap");
  const wheelRim = s("wheelRim");
  const hubDiameter = s("hubDiameter");
  const spokeDiameter = s("spokeDiameter");
  const frontHub = s("frontHub");
  const rearHub = s("rearHub");
  const steeringLock = s("steeringLock");
  const seatTubeLen: E = stated.seatTube ?? prod(form.seatTube, saddleHeight);

  const radius: E = half(wheelDiameter);
  const tube: E = half(frameTube);
  const stay: E = half(stayTube);
  const clear: E = sum(half(tyreWidth), tyreGap);
  const beside: E = sum(clear, stay);
  const arm: E = diff(half(stance), half(form.crank));
  const axleR: E = half(form.axle);
  const hubR: E = half(hubDiameter);
  const rimOuter: E = diff(radius, tyreDepth);
  const rimInner: E = diff(rimOuter, wheelRim);
  const cos = (deg: E): E => AutoMovieArchetypeMeasure.cos(deg);
  const sin = (deg: E): E => AutoMovieArchetypeMeasure.sin(deg);

  const bracket: Pt = [0, bottomBracket, 0];
  const seat: Pt = [0, sum(bottomBracket, prod(seatTubeLen, sin(seatAngle))), neg(prod(seatTubeLen, cos(seatAngle)))];
  const saddled: Pt = [0, sum(bottomBracket, prod(saddleHeight, sin(seatAngle))), neg(prod(saddleHeight, cos(seatAngle)))];
  const nose: Pt = [0, saddled[1], sum(saddled[2], half(saddleLength))];
  const bars: Pt = [0, nose[1], sum(nose[2], reach)];
  const stemAngle = diff(sum(90, form.stemRise), headAngle);
  const steerer: Pt = [0, diff(bars[1], prod(stemLen, sin(stemAngle))), diff(bars[2], prod(stemLen, cos(stemAngle)))];
  const offsetX: E = prod(forkOffset, cos(headAngle));
  const offsetY: E = prod(forkOffset, sin(headAngle));
  const columnLen: E = AutoMovieArchetypeMeasure.quantity("columnLength");
  const columnRun: E = AutoMovieArchetypeMeasure.quantity("columnRun");
  const rearRun: E = AutoMovieArchetypeMeasure.quantity("rearRun");

  const frontAxle: Pt = [0, radius, sum(steerer[2], offsetY, columnRun)];
  const rearAxle: Pt = [0, radius, rearRun];
  const crownDist: E = sum(radius, tyreGap, stay);
  const onFork = (dist: E): Pt => {
    const h = diff(dist, columnLen);
    return [0, sum(steerer[1], prod(h, sin(headAngle))), diff(steerer[2], prod(h, cos(headAngle)))];
  };
  const crownPoint = onFork(crownDist);
  const footPoint = onFork(sum(crownDist, prod(2, form.tubes.foot, stay)));
  const neckPoint = onFork(diff(columnLen, prod(form.tubes.neck, tube)));
  const downPoint = onFork(sum(crownDist, prod(2, form.tubes.foot, stay), prod(form.tubes.down, tube)));
  const topPoint = onFork(sum(prod(diff(1, form.tubes.top), sum(crownDist, prod(2, form.tubes.foot, stay))), prod(form.tubes.top, diff(columnLen, prod(form.tubes.neck, tube)))));

  const rearOut: E = sum(half(rearHub), stay);
  const frontOut: E = sum(half(frontHub), stay);

  const frameM = { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.frame, weight: { type: "allocated" as const } };
  const metalM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.metal, weight: { type: "allocated" as const } };
  const barM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.handlebar, weight: { type: "allocated" as const } };
  const tyreM = { ...AutoMovieArchetypeMatter.shared("rubber"), color: colors.tyres, weight: { type: "allocated" as const } };
  const spokeM = { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.spokes, weight: { type: "allocated" as const } };
  const saddleM = { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.saddle, weight: { type: "allocated" as const } };
  const pedalM = { ...AutoMovieArchetypeMatter.shared("nylon"), color: colors.pedals, weight: { type: "allocated" as const } };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
    steering: { root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns(steerer, [{ axis: "x", degrees: diff(headAngle, 90) }]), "base") },
    crank: { root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(bracket, [1, 0, 0], [0, 0, 1]), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = {
    body: { seat: AutoMovieArchetypeContact.seat({ frame: idFrame(nose), width: saddleWidth, depth: saddleLength }) },
    steering: {},
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, AutoMovieArchetypeBandRoll.IInput> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = { seat: AutoMovieArchetypePart.ref("body", "seat") };

  const addLeaf = (
    owner: string,
    useId: string,
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    matter: AutoMovieArchetypeMatter.Matter,
    frame = idFrame(),
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): void => {
    frames[owner]![`m-${useId}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[useId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawing === undefined ? {} : { drawing }),
      }),
    );
    joins[useId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `m-${useId}`), AutoMovieArchetypePart.ref(useId, "origin"));
  };
  const bar = (owner: string, useId: string, r: E, from: Pt, to: Pt, matter: AutoMovieArchetypeMatter.Matter, drawing: IAutoMoviePartLeaf["drawing"] = EASED_ROD) =>
    addLeaf(owner, useId, { type: "strut", from: anchor(from), to: anchor(to), radius: r }, matter, idFrame(), drawings?.[useId] ?? drawing);
  const acrossTube = (owner: string, useId: string, outer: E, inner: E, at: Pt, hw: E, matter: AutoMovieArchetypeMatter.Matter, drawing: IAutoMoviePartLeaf["drawing"] = EASED_ROD) =>
    addLeaf(owner, useId, { type: "tube", stations: [{ y: 0, outer, inner }, { y: prod(2, hw), outer, inner }] }, matter, AutoMovieArchetypeLocalFrame.facing([diff(at[0], hw), at[1], at[2]], [1, 0, 0], [0, 0, 1]), drawings?.[useId] ?? drawing);

  // Body frame tubes & saddle.
  acrossTube("body", "bottomBracket", prod(form.tubes.bracket, tube), diff(prod(form.tubes.bracket, tube), frameWall), bracket, sum(beside, stay), frameM);
  bar("body", "seatTube", tube, bracket, seat, frameM);
  bar("body", "seatPost", stay, seat, [0, diff(saddled[1], form.saddle.thick), saddled[2]], metalM);
  bar("body", "headTube", prod(form.tubes.head, tube), footPoint, neckPoint, frameM);
  bar("body", "downTube", tube, bracket, downPoint, frameM);
  bar("body", "topTube", tube, seat, topPoint, frameM);
  acrossTube("body", "rearAxle", axleR, 0, rearAxle, sum(rearOut, stay), metalM);
  addLeaf("body", "saddle", { type: "box", width: saddleWidth, height: form.saddle.thick, depth: saddleLength }, saddleM, idFrame([0, diff(saddled[1], half(form.saddle.thick)), saddled[2]]), drawings?.["body-saddle"] ?? MOULDED_BOX);

  // Steering assembly: fork, steerer, stem, handlebar & grips.
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const end: Pt = [prod(sign, rearOut), rearAxle[1], rearAxle[2]];
    bar("body", `${side}ChainStay`, stay, [prod(sign, form.tubes.stays, clear), bracket[1], bracket[2]], end, frameM);
    bar("body", `${side}SeatStay`, stay, end, [prod(sign, clear), seat[1], seat[2]], frameM);
    bar("steering", `${side}Fork`, stay, [prod(sign, frontOut), frontAxle[1], frontAxle[2]], [prod(sign, beside), crownPoint[1], crownPoint[2]], frameM);
    frameSites.steering![`${side}Grip`] = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([prod(sign, diff(half(handlebarWidth), half(form.grip))), bars[1], bars[2]], [0, 1, 0], [sign, 0, 0]),
      length: form.grip,
      radius: half(gripDiameter),
    });
    pubSites[`${side}Grip`] = AutoMovieArchetypePart.ref("steering", `${side}Grip`);
    frames.steering![`${side}Grip`] = AutoMovieArchetypeLocalFrame.port(frameSites.steering![`${side}Grip`]!.frame, "both");
  }
  acrossTube("steering", "frontAxle", axleR, 0, frontAxle, sum(frontOut, stay), metalM);
  acrossTube("steering", "forkCrown", stay, diff(stay, frameWall), crownPoint, beside, frameM);
  bar("steering", "steerer", prod(form.tubes.steerer, tube), crownPoint, steerer, frameM);
  bar("steering", "stem", stay, steerer, bars, metalM);
  acrossTube("steering", "handlebar", half(gripDiameter), diff(half(gripDiameter), frameWall), bars, half(handlebarWidth), barM, EASED_ROD);

  // Crank & counter-rotating level pedals.
  acrossTube("crank", "spindle", form.axle, 0, bracket, arm, metalM);
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const pin: Pt = [prod(sign, arm), sum(bottomBracket, prod(sign, crankLen)), 0];
    const root: Pt = [prod(sign, arm), bottomBracket, 0];
    bar("crank", `${side}Crank`, half(form.crank), root, pin, metalM);
    const spName = `${side}Spindle`;
    const spFrame = AutoMovieArchetypeLocalFrame.facing(pin, [1, 0, 0], [0, 0, 1]);
    frames.crank![`${spName}Pivot`] = AutoMovieArchetypeLocalFrame.port(spFrame, "support");
    const middle: Pt = [prod(0.5, sign, sum(stance, pedalWidth)), pin[1], 0];
    frames[spName] = { root: AutoMovieArchetypeLocalFrame.port(spFrame, "base") };
    frameSites[spName] = { [`${side}Pedal`]: AutoMovieArchetypeContact.pad({ frame: idFrame(middle), width: pedalWidth, depth: pedalDepth }) };
    frames[spName]![`${side}Pedal`] = AutoMovieArchetypeLocalFrame.port(idFrame(middle), "both");
    pubSites[`${side}Pedal`] = AutoMovieArchetypePart.ref(spName, `${side}Pedal`);
    addLeaf(spName, `pedal-${side}`, { type: "box", width: pedalWidth, height: form.pedal, depth: pedalDepth }, pedalM, idFrame([middle[0], diff(middle[1], half(form.pedal)), 0]), drawings?.[`${spName}-pedal`] ?? MOULDED_BOX);
    joins[spName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("crank", `${spName}Pivot`), AutoMovieArchetypePart.ref(spName, "root"), "endless", { drive: "follower" });
    controls[spName] = { joint: spName };
  }

  // Spoked wheels with tyre, rim, hub and rolling bands using exact `wheel-front`/`wheel-rear` naming.
  const addWheel = (which: "front" | "rear", owner: string, centre: Pt, hubLen: E) => {
    const spin = `${which}Spin`;
    const wFrame = AutoMovieArchetypeLocalFrame.facing(centre, [1, 0, 0], [0, 0, 1]);
    const nearFrame = AutoMovieArchetypeLocalFrame.facing([diff(centre[0], half(tyreWidth)), centre[1], centre[2]], [1, 0, 0], [0, 0, 1]);
    const hubFrame = AutoMovieArchetypeLocalFrame.facing([diff(centre[0], half(hubLen)), centre[1], centre[2]], [1, 0, 0], [0, 0, 1]);
    frames[owner]![`${spin}Pivot`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    frames[spin] = {
      root: AutoMovieArchetypeLocalFrame.port(wFrame, "base"),
      treadAt: AutoMovieArchetypeLocalFrame.port(nearFrame, "support"),
      [`${spin}Mark`]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([centre[0], centre[1], sum(centre[2], radius)], [1, 0, 0], [0, 0, 1]), "both"),
    };
    const tyreId = `wheel-${which}`;
    const rimId = `wheel-${which}-rim`;
    const hubId = `wheel-${which}-hub`;
    addLeaf(spin, tyreId, { type: "tube", stations: [{ y: 0, outer: radius, inner: rimOuter }, { y: tyreWidth, outer: radius, inner: rimOuter }] }, tyreM, nearFrame, drawings?.[tyreId] ?? CONTOURED_RING(0.55));
    addLeaf(spin, rimId, { type: "tube", stations: [{ y: 0, outer: rimOuter, inner: rimInner }, { y: tyreWidth, outer: rimOuter, inner: rimInner }] }, metalM, nearFrame, drawings?.[rimId] ?? CONTOURED_RING(0.4));
    addLeaf(spin, hubId, { type: "tube", stations: [{ y: 0, outer: hubR, inner: axleR }, { y: hubLen, outer: hubR, inner: axleR }] }, metalM, hubFrame, drawings?.[hubId] ?? EASED_ROD);
    const spokeId = `wheel-${which}-spoke`;
    frames[spin]![`m-${spokeId}`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    uses[spokeId] = AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypePart.leaf({
        element: { ...spokeM, shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([0, 0, rimInner]), radius: half(spokeDiameter) } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
      course: { shape: { type: "circle" }, count: spokes, least: 3 },
    }));
    joins[spokeId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(spin, `m-${spokeId}`), AutoMovieArchetypePart.ref(spokeId, "base"));
    joins[spin] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(owner, `${spin}Pivot`), AutoMovieArchetypePart.ref(spin, "root"), "endless");
    controls[spin] = { joint: spin };
    pubPorts[`${spin}Mark`] = AutoMovieArchetypePart.ref(spin, `${spin}Mark`);
    bands[`${spin}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(spin, "treadAt"),
      axis: { joint: spin },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius,
      interval: [0, tyreWidth],
      material: "rubber",
    });
  };
  addWheel("front", "steering", frontAxle, frontHub);
  addWheel("rear", "body", rearAxle, rearHub);

  const chainline: E = neg(s("chainLine"));
  const chainRing = (teeth: number): E =>
    AutoMovieArchetypeMeasure.ratio(
      prod(teeth, form.chain.pitch),
      prod(360, AutoMovieArchetypeUnits.DEGREE),
    );
  const chainUnits = {
    chainStep: "m" as const, sprocketRadius: "m" as const, chainRun: "m" as const,
    chainLean: "degrees" as const, stayRun: "m" as const, chainClimb: "degrees" as const,
  };
  const chainLaws = {
    chainRun: { type: "offset" as const, distance: "stayLength" as const, perpendicular: "chainStep" as const, sense: "positive" as const },
    chainLean: { type: "inclination" as const, rise: "chainStep" as const, run: "chainRun" as const },
    stayRun: AutoMovieArchetypeMeasure.product<"rearRun">([-1, { dimension: "rearRun" }]),
    chainClimb: { type: "inclination" as const, rise: "bracketDrop" as const, run: "stayRun" as const },
  };
  let chainBindings: Record<string, E> = {};
  const firstGear = gears[0];
  if (firstGear !== undefined) {
    const ring = chainRing(firstGear.chainring);
    const sprocket = chainRing(firstGear.sprocket);
    chainBindings = {
      chainStep: diff(ring, sprocket),
      sprocketRadius: sprocket,
    };
    const plate = form.chain.plate;
    addLeaf("crank", "chainring", {
      type: "tube",
      stations: [
        { y: 0, outer: ring, inner: prod(form.chain.ring, ring) },
        { y: plate, outer: ring, inner: prod(form.chain.ring, ring) },
      ],
    }, metalM, AutoMovieArchetypeLocalFrame.facing(
      [sum(bracket[0], chainline, neg(half(plate))), bracket[1], bracket[2]],
      [1, 0, 0], [0, 0, 1],
    ));
    addLeaf("rearSpin", "sprocket", {
      type: "tube",
      stations: [{ y: 0, outer: sprocket, inner: 0 }, { y: plate, outer: sprocket, inner: 0 }],
    }, metalM, AutoMovieArchetypeLocalFrame.facing(
      [sum(rearAxle[0], chainline, neg(half(plate))), rearAxle[1], rearAxle[2]],
      [1, 0, 0], [0, 0, 1],
    ));
    const linkLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: {
          type: "box",
          width: form.chain.width,
          height: form.chain.pitch,
          depth: prod(2, form.chain.link),
        },
        material: "steel",
        color: colors.chain,
        weight: { type: "allocated" as const },
      },
      ports: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
    });
    const chainPart = AutoMovieArchetypePart.assemble({
      base: "anchor",
      uses: {
        anchor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
        })),
        link: AutoMovieArchetypePart.use(linkLeaf, {
          course: {
            shape: {
              type: "path",
              closed: true,
              link: form.chain.pitch,
              pieces: [
                { radius: sprocket, turn: diff(90, { dimension: "chainLean" }) },
                { length: { dimension: "chainRun" } },
                { radius: ring, turn: sum(180, prod(2, { dimension: "chainLean" })) },
                { length: { dimension: "chainRun" } },
                { radius: sprocket, turn: diff(90, { dimension: "chainLean" }) },
              ],
            },
            spacing: { most: form.chain.pitch },
            travels: {
              by: "chainDrive",
              step: AutoMovieArchetypeMeasure.ratio(360, firstGear.chainring),
              closed: true,
            },
          },
        }),
      },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
      controls: { chainDrive: { channel: "chainDrive" } },
      rig: {
        channels: [AutoMovieArchetypeCoupling.channel({
          id: "chainDrive",
          unit: "deg",
          range: null,
          rest: 0,
        })],
      },
    });
    const chainStart: Pt = [chainline, rearAxle[1], rearAxle[2]];
    frames.body!.chainMount = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing(chainStart, [1, 0, 0], [0, 0, 1]),
      "support",
    );
    uses.chain = AutoMovieArchetypePart.use(chainPart);
    joins.chain = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "chainMount"),
      AutoMovieArchetypePart.ref("chain", "base"),
    );
  }

  // Steering & crank joints.
  frames.body!.steeringPivot = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns(steerer, [{ axis: "x", degrees: diff(headAngle, 90) }]), "support");
  frames.body!.crankPivot = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(bracket, [1, 0, 0], [0, 0, 1]), "support");
  joins.steering = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "steeringPivot"), AutoMovieArchetypePart.ref("steering", "root"), [neg(steeringLock), steeringLock], { home: 0 });
  joins.crank = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "crankPivot"), AutoMovieArchetypePart.ref("crank", "root"), "endless");
  controls.steering = { joint: "steering" };
  controls.crank = { joint: "crank" };

  for (const m of Object.keys(frames)) uses[m] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[m]!, frameSites[m]));

  const freewheels = gears.map((gear, place) => AutoMovieArchetypeCoupling.freewheel({
    id: `freewheel${place}`,
    leader: "crank",
    follower: "rearSpin",
    ratio: AutoMovieArchetypeMeasure.ratio(gear.chainring, gear.sprocket),
    ahead: "greater",
    ...(gears.length < 2
      ? {}
      : { while: [{ by: "gear", from: place, to: place }] }),
  }));
  const couplings = [
    AutoMovieArchetypeCoupling.follow({ id: "leftSpindleFollows", leader: "crank", follower: "leftSpindle" }, -1),
    AutoMovieArchetypeCoupling.follow({ id: "rightSpindleFollows", leader: "crank", follower: "rightSpindle" }, -1),
    ...freewheels,
  ];
  if (gears.length >= 2) controls.gear = { channel: "gear" };
  const inner = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    bands,
    rig: {
      couplings,
      ...(gears.length < 2
        ? {}
        : {
            channels: [AutoMovieArchetypeCoupling.channel({
              id: "gear",
              unit: "1",
              range: { least: 0, most: gears.length - 1 },
              rest: 0,
            })],
          }),
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "leftRight",
          across: "x",
          pairs: [["leftGrip", "rightGrip"], ["leftPedal", "rightPedal"], ["leftSpindle", "rightSpindle"]],
          opposed: ["steering"],
        }),
      ],
    },
    totalKg: mass,
  });

  const baseUnits = {
    columnRise: "m" as const, columnAngle: "degrees" as const, columnLength: "m" as const,
    columnRun: "m" as const, stayLength: "m" as const, bracketDrop: "m" as const, rearRun: "m" as const,
  };
  const baseLaws = {
    columnLength: { type: "incline" as const, projection: "columnRise" as const, angle: "columnAngle" as const, axis: "across" as const },
    columnRun: { type: "run" as const, rise: "columnRise" as const, angle: "columnAngle" as const },
    rearRun: { type: "offset" as const, distance: "stayLength" as const, perpendicular: "bracketDrop" as const, sense: "negative" as const },
  };
  type BicycleDraw =
    | "columnRise" | "columnAngle" | "columnLength" | "columnRun"
    | "stayLength" | "bracketDrop" | "rearRun";
  type ChainDraw = "chainStep" | "sprocketRadius" | "chainRun" | "chainLean" | "stayRun" | "chainClimb";
  const draw = firstGear === undefined
    ? AutoMovieArchetypeDraw.draw<BicycleDraw>({
        family: "bicycleAxles",
        units: baseUnits,
        laws: baseLaws,
        unseeded: "midpoint",
      })
    : AutoMovieArchetypeDraw.draw<BicycleDraw | ChainDraw>({
        family: "bicycleAxles",
        units: { ...baseUnits, ...chainUnits },
        laws: { ...baseLaws, ...chainLaws },
        unseeded: "midpoint",
      });
  const bindings: Record<string, E> = {
    columnRise: diff(sum(steerer[1], offsetX), radius),
    columnAngle: headAngle,
    stayLength: chainstay,
    bracketDrop: diff(bottomBracket, radius),
    ...chainBindings,
  };
  const portKeys = Object.keys(inner.ports ?? {});
  const siteKeys = Object.keys(inner.sites ?? {});
  const ctrlKeys = Object.keys(inner.controls ?? {});
  const bandKeys = Object.keys(inner.bands ?? {});
  return AutoMovieArchetypePart.assemble({
    draw: AutoMovieArchetypeDraw.draw({
      family: "bicycle",
      units: {
        headAngle: BICYCLE_UNITS.headAngle,
        wheelDiameter: BICYCLE_UNITS.wheelDiameter,
        lean: BICYCLE_UNITS.lean,
      },
    }),
    bindings: { headAngle, wheelDiameter, lean: s("lean") },
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: Object.fromEntries(portKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(siteKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(ctrlKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    bands: Object.fromEntries(bandKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
  });
}
