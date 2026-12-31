import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTether } from "../../templates/mechanisms/AutoMovieArchetypeTether";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Vec = readonly [Measure, Measure, Measure];
type Frame = IAutoMoviePartPort["frame"];
type ExportRefs = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type ExportBands = Record<
  string,
  NonNullable<NonNullable<AutoMovieArchetypeTether.IInput["publish"]>["bands"]>[string]
>;

const IDENTITY: Frame = { type: "turns", xyz: [0, 0, 0], turns: [] };
const REVERSE_X: Frame = { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 180 }] };
const TURN_X_POSITIVE: Frame = { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 90 }] };
const TURN_X_NEGATIVE: Frame = { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: -90 }] };
const TURN_Z_POSITIVE: Frame = { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] };
const TURN_Z_NEGATIVE: Frame = { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: -90 }] };
const ORIGIN: Vec = [0, 0, 0];
const ANCHOR_X: Vec = [1, 0, 0];

/** A load that swings, aims and twists from an anchor on a visible line. */
export function declareTetherPart(input: AutoMovieArchetypeTether.IInput): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {
    [input.base]: asUse(input.body),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    ...(input.publish?.controls ?? {}),
  };
  const ports: ExportRefs = { ...(input.publish?.ports ?? {}) };
  const sites: ExportRefs = { ...(input.publish?.sites ?? {}) };
  const bands: ExportBands = { ...(input.publish?.bands ?? {}) };
  const lines: Record<string, NonNullable<IAutoMoviePartAssembly["lines"]>[string]> = {};

  for (const [key, load] of Object.entries(input.loads)) {
    const swingName: string = load.names?.swing ?? `${key}Swing`;
    const aimName: string = load.names?.aim ?? `${key}Aim`;
    const twistName: string | undefined =
      load.twist === undefined ? undefined : load.names?.twist ?? `${key}Twist`;
    const drawName: string | undefined =
      load.draw === undefined ? undefined : load.names?.draw ?? `${key}Draw`;
    const prefix = `tether/${key}`;
    const anchor = `${prefix}/anchor`;
    const swing = `${prefix}/swing`;
    const aim = `${prefix}/aim`;
    const aboutStage = `${prefix}/aboutStage`;
    const tip = `${prefix}/tip`;
    const pivot = `${prefix}/pivot`;
    const twistStage = `${prefix}/twistStage`;
    const slider = `${prefix}/slider`;

    uses[key] = asUse(load.part, load.demand);
    uses[anchor] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(anchorPorts(load)));
    joins[`${prefix}/anchor`] = AutoMovieArchetypePart.fixed(load.at, AutoMovieArchetypePart.ref(anchor, "base"));

    uses[swing] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(swingPorts(load)));
    joins[swingName] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref(anchor, load.about === undefined ? "to" : "about"),
      AutoMovieArchetypePart.ref(swing, "base"),
      load.swing,
    );
    controls[swingName] = { joint: swingName };

    uses[aim] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(aimPorts(load)));
    joins[aimName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(swing, "aim"), AutoMovieArchetypePart.ref(aim, "base"), load.aim);
    controls[aimName] = { joint: aimName };

    let oriented: IAutoMoviePartRef;
    if (load.about === undefined) {
      oriented = AutoMovieArchetypePart.ref(aim, "exit");
    } else {
      uses[aboutStage] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: basePort(IDENTITY),
        exit: supportPort(restoringFrame(load.to, load.about)),
      }));
      joins[`${prefix}/aboutStage`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(aim, "exit"), AutoMovieArchetypePart.ref(aboutStage, "base"));
      oriented = AutoMovieArchetypePart.ref(aboutStage, "exit");
    }

    const length: Measure = sqrt(dot(load.to, load.to));
    const place = offsetFrame(length);
    uses[tip] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: basePort(IDENTITY),
      rail: supportPort(place),
      railReverse: supportPort(offsetFrame(length, REVERSE_X)),
      socket: basePort(place),
    }));
    joins[`${prefix}/tip`] = AutoMovieArchetypePart.fixed(oriented, AutoMovieArchetypePart.ref(tip, "base"));

    let finalFrame: string = tip;
    if (load.twist !== undefined) {
      uses[pivot] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: basePort(IDENTITY),
        turn: supportPort(IDENTITY),
      }));
      joins[`${prefix}/pivot`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(tip, "rail"), AutoMovieArchetypePart.ref(pivot, "base"));
      uses[twistStage] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: basePort(IDENTITY),
        rail: supportPort(IDENTITY),
        railReverse: supportPort(REVERSE_X),
        socket: basePort(IDENTITY),
      }));
      joins[twistName!] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(pivot, "turn"), AutoMovieArchetypePart.ref(twistStage, "base"), load.twist);
      controls[twistName!] = { joint: twistName! };
      finalFrame = twistStage;
    }

    const mount: IAutoMoviePartRef = AutoMovieArchetypePart.ref(key, load.demand.mount);
    if (load.draw === undefined) {
      joins[`${prefix}/mount`] = AutoMovieArchetypePart.fixed(mount, AutoMovieArchetypePart.ref(finalFrame, "socket"));
    } else {
      const towardAnchor = load.draw.toward === "anchor";
      uses[slider] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: basePort(IDENTITY),
        socket: basePort(towardAnchor ? REVERSE_X : IDENTITY),
      }));
      joins[drawName!] = AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref(finalFrame, towardAnchor ? "railReverse" : "rail"),
        AutoMovieArchetypePart.ref(slider, "base"),
        load.draw.range,
      );
      controls[drawName!] = { joint: drawName! };
      joins[`${prefix}/mount`] = AutoMovieArchetypePart.fixed(mount, AutoMovieArchetypePart.ref(slider, "socket"));
    }

    lines[`${key}Line`] = {
      ...load.line,
      from: load.line.from ?? { at: load.at },
      to: { at: mount },
    };
    publish(load, key, ports, sites, controls, bands);
  }

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(Object.keys(ports).length ? { ports } : {}),
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    lines,
    ...(input.publish?.draw === undefined ? {} : { draw: input.publish.draw }),
    ...(input.publish?.ground === undefined ? {} : { ground: input.publish.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
    ...(input.publish?.rig === undefined ? {} : { rig: input.publish.rig }),
  });
}

function anchorPorts(load: AutoMovieArchetypeTether.ILoad): IAutoMoviePartFrameOnly["ports"] {
  const ports: Record<string, IAutoMoviePartPort> = {
    base: basePort(IDENTITY),
    to: supportPort({
      type: "facing",
      xyz: ORIGIN,
      out: load.to,
      along: ANCHOR_X,
    }),
  };
  if (load.about !== undefined) {
    ports.about = supportPort({
      type: "facing",
      xyz: ORIGIN,
      out: load.about,
      along: load.to,
    });
  }
  return ports;
}

function swingPorts(load: AutoMovieArchetypeTether.ILoad): IAutoMoviePartFrameOnly["ports"] {
  return {
    base: basePort(IDENTITY),
    aim: supportPort(load.about === undefined ? TURN_Z_NEGATIVE : TURN_X_POSITIVE),
  };
}

function aimPorts(load: AutoMovieArchetypeTether.ILoad): IAutoMoviePartFrameOnly["ports"] {
  return {
    base: basePort(IDENTITY),
    exit: supportPort(load.about === undefined ? TURN_Z_POSITIVE : TURN_X_NEGATIVE),
  };
}

function basePort(frame: Frame): IAutoMoviePartPort {
  return { frame, accepts: "base" };
}

function supportPort(frame: Frame): IAutoMoviePartPort {
  return { frame, accepts: "support" };
}

function offsetFrame(length: Measure, turns: Frame = IDENTITY): Frame {
  return {
    type: "turns",
    xyz: [0, length, 0],
    turns: "type" in turns && turns.type === "turns" ? [...turns.turns] : [],
  };
}

function restoringFrame(
  to: readonly [Measure, Measure, Measure],
  about: readonly [Measure, Measure, Measure],
): Frame {
  const xAxis = unit(project(to, about));
  const yAxis = unit(about);
  const zAxis = unit(cross(xAxis, yAxis));
  const targetX = unit(project(ANCHOR_X, to));
  return {
    type: "facing",
    xyz: ORIGIN,
    out: [dot(to, xAxis), dot(to, yAxis), dot(to, zAxis)],
    along: [dot(targetX, xAxis), dot(targetX, yAxis), dot(targetX, zAxis)],
  };
}

function project(a: Vec, b: Vec): Vec {
  const factor = divide(dot(a, b), dot(b, b));
  return [
    subtract(a[0], multiply(b[0], factor)),
    subtract(a[1], multiply(b[1], factor)),
    subtract(a[2], multiply(b[2], factor)),
  ];
}

function unit(a: Vec): Vec {
  const length = sqrt(dot(a, a));
  return [divide(a[0], length), divide(a[1], length), divide(a[2], length)];
}

function cross(a: Vec, b: Vec): Vec {
  return [
    subtract(multiply(a[1], b[2]), multiply(a[2], b[1])),
    subtract(multiply(a[2], b[0]), multiply(a[0], b[2])),
    subtract(multiply(a[0], b[1]), multiply(a[1], b[0])),
  ];
}

function dot(a: Vec, b: Vec): Measure {
  return AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([a[0], b[0]]),
    AutoMovieArchetypeMeasure.product([a[1], b[1]]),
    AutoMovieArchetypeMeasure.product([a[2], b[2]]),
  ]);
}

function subtract(left: Measure, right: Measure): Measure {
  return AutoMovieArchetypeMeasure.difference(left, right);
}

function multiply(left: Measure, right: Measure): Measure {
  return AutoMovieArchetypeMeasure.product([left, right]);
}

function divide(left: Measure, right: Measure): Measure {
  return AutoMovieArchetypeMeasure.ratio(left, right);
}

function sqrt(value: Measure): Measure {
  return AutoMovieArchetypeMeasure.sqrt(value);
}

function asUse(
  part: IAutoMoviePart | IAutoMoviePartUse,
  demand?: AutoMovieArchetypeTether.ILoad["demand"],
): IAutoMoviePartUse {
  const source: IAutoMoviePartUse = "part" in part ? part : AutoMovieArchetypePart.use(part);
  if (demand === undefined) return source;
  const prior: IAutoMoviePartSlot["demand"] = source.slot?.demand;
  return {
    ...source,
    slot: {
      ...source.slot,
      demand: prior === undefined ? demand : {
        ...prior,
        ...demand,
        ...(prior.ports && { ports: { ...prior.ports, ...demand.ports } }),
        ...(prior.controls && { controls: { ...prior.controls, ...demand.controls } }),
        ...(prior.sites && { sites: { ...prior.sites, ...demand.sites } }),
        ...(prior.maxSize && { maxSize: { ...prior.maxSize, ...demand.maxSize } }),
      },
    },
  };
}

function publish(
  load: AutoMovieArchetypeTether.ILoad,
  key: string,
  ports: ExportRefs,
  sites: ExportRefs,
  controls: Record<string, IAutoMoviePartAssembly.Control>,
  bands: ExportBands,
): void {
  for (const [out, own] of Object.entries(load.publish?.ports ?? {}))
    ports[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(load.publish?.sites ?? {}))
    sites[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(load.publish?.controls ?? {}))
    controls[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(load.publish?.bands ?? {}))
    bands[out] = AutoMovieArchetypePart.ref(key, own);
}
