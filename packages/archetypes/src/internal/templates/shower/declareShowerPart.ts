import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartOutput,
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
import type { AutoMovieArchetypeShower } from "../../../templates/architecture/AutoMovieArchetypeShower";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const MOST_COPIES = 0xffff_ffff;
const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/**
 * Declare a shower stall with its back at `Z = 0` and its entry toward `+Z`, a wall seat on `+X`
 * and the valve and the head on `-X`.
 */
export function declareShowerPart(bands: typeof AutoMovieArchetypeShower.BANDS, params: AutoMovieArchetypeShower.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = 85, source, stream, build, drawings, ...stated } = params;
  const usePublished = (source ?? "published") === "published";
  const threads: number = build?.threads ?? 12;
  const ring: number = build?.ring ?? 0.7;
  const interior: Measure = stated.interior ?? 0.915;
  const wall: Measure = stated.wall ?? 0.05;
  const wallHeight: Measure = stated.wallHeight ?? 2;
  const threshold: Measure = stated.threshold ?? 0.013;
  const seatHeight: Measure = stated.seat ?? 0.4575;
  const seatDepth: Measure = stated.seatDepth ?? 0.3925;
  const seatThickness: Measure = stated.seatThickness ?? 0.03;
  const seatGap: Measure = stated.seatGap ?? 0.075;
  const controlHeight: Measure = stated.control ?? 1.0925;
  const valveRadius: Measure = stated.valveRadius ?? 0.03;
  const valveProjection: Measure = stated.valveProjection ?? 0.04;
  const valveTurn: Measure = stated.valveTurn ?? 150;
  const sprayHeight: Measure = stated.sprayHeight ?? 1.9;
  const sprayReach: Measure = stated.sprayReach ?? 0.15;
  const headRadius: Measure = stated.headRadius ?? 0.06;
  const headThickness: Measure = stated.headThickness ?? 0.03;
  const armRadius: Measure = stated.armRadius ?? 0.01;
  const drainRadius: Measure = stated.drainRadius ?? 0.05;
  const drainRise: Measure = stated.drainRise ?? 0.002;

  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, interior]);
  const side: Measure = AutoMovieArchetypeMeasure.product([-0.5, interior]);
  const outer: Measure = AutoMovieArchetypeMeasure.sum([x, wall]);
  const negOuter: Measure = AutoMovieArchetypeMeasure.product([-1, outer]);
  const front: Measure = AutoMovieArchetypeMeasure.sum([wall, interior]);
  const centre: Measure = AutoMovieArchetypeMeasure.sum([wall, x]);
  const run: Measure = AutoMovieArchetypeMeasure.difference(interior, seatGap);
  const knob: Measure = AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, run])]);
  const seat: Measure = AutoMovieArchetypeMeasure.sum([threshold, seatHeight]);
  const control: Measure = AutoMovieArchetypeMeasure.sum([threshold, controlHeight]);
  const headX: Measure = AutoMovieArchetypeMeasure.sum([side, sprayReach]);
  const spray: Measure = AutoMovieArchetypeMeasure.sum([threshold, sprayHeight]);
  const arm: Measure = AutoMovieArchetypeMeasure.sum([spray, headThickness, armRadius]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const addBlock = (key: string, material: AutoMovieArchetypeMatter.Kind, low: Point, high: Point, share: number): void => {
    const id = `body-${key}`;
    const width: Measure = AutoMovieArchetypeMeasure.difference(high[0], low[0]);
    const height: Measure = AutoMovieArchetypeMeasure.difference(high[1], low[1]);
    const depth: Measure = AutoMovieArchetypeMeasure.difference(high[2], low[2]);
    const at: Point = [
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
    ];
    const matter = AutoMovieArchetypeMatter.weighed(material);
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: { type: "box", width, height, depth },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]), "support");
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const addTube = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    key: string,
    material: AutoMovieArchetypeMatter.Kind,
    radius: Measure,
    length: Measure,
    at: Point,
    out: readonly [number, number, number] | undefined,
    share: number,
  ): void => {
    const id = `${member}-${key}`;
    const matter = AutoMovieArchetypeMatter.weighed(material);
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: length, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    const frame = out === undefined
      ? AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1])
      : AutoMovieArchetypeLocalFrame.facing(at, out, out[0] !== 0 ? [0, 0, 1] : [1, 0, 0]);
    memberPorts[mount] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  addBlock("tray", "acrylic", [negOuter, 0, 0], [outer, threshold, front], 15);
  addBlock("back", "acrylic", [negOuter, threshold, 0], [outer, wallHeight, wall], 20);
  addBlock("left", "acrylic", [x, threshold, wall], [outer, wallHeight, front], 18);
  addBlock("right", "acrylic", [negOuter, threshold, wall], [side, wallHeight, front], 18);
  addBlock(
    "seat",
    "acrylic",
    [AutoMovieArchetypeMeasure.difference(x, seatDepth), AutoMovieArchetypeMeasure.difference(seat, seatThickness), wall],
    [x, seat, AutoMovieArchetypeMeasure.sum([wall, run])],
    6,
  );
  addTube("body", bodyPorts, "arm", "brass", armRadius, sprayReach, [side, arm, knob], [1, 0, 0], 0.4);
  addTube("body", bodyPorts, "head", "brass", headRadius, headThickness, [headX, spray, knob], undefined, 0.6);
  addTube("body", bodyPorts, "drain", "stainlessSteel", drainRadius, drainRise, [0, threshold, centre], undefined, 0.3);

  const addSite = (member: string, memberPorts: Record<string, IAutoMoviePartPort>, memberSites: Record<string, Site>, key: string, site: Site): void => {
    memberPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    memberSites[key] = site;
    const ref = AutoMovieArchetypePart.ref(member, key);
    ports[key] = ref;
    sites[key] = ref;
  };

  addSite("body", bodyPorts, bodySites, "top", AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, threshold, centre], [0, 1, 0], [1, 0, 0]),
    width: interior,
    depth: interior,
  }));
  addSite("body", bodyPorts, bodySites, "threshold", AutoMovieArchetypeContact.edge({
    frame: AutoMovieArchetypeLocalFrame.facing([0, threshold, front], [0, 1, 0], [1, 0, 0]),
    length: interior,
  }));
  addSite("body", bodyPorts, bodySites, "entry", AutoMovieArchetypeContact.opening({
    frame: AutoMovieArchetypeLocalFrame.facing([0, threshold, front], [0, 1, 0], [-1, 0, 0]),
    width: interior,
    height: AutoMovieArchetypeMeasure.difference(wallHeight, threshold),
  }));
  addSite("body", bodyPorts, bodySites, "seat", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(x, seatDepth), seat, knob], [0, 1, 0], [0, 0, 1]),
    width: run,
    depth: seatDepth,
  }));
  addSite("body", bodyPorts, bodySites, "spray", AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([headX, spray, knob], [0, -1, 0], [1, 0, 0]),
    radius: headRadius,
  }));

  const valveFrame = AutoMovieArchetypeLocalFrame.facing([side, control, knob], [1, 0, 0], [0, 0, 1]);
  bodyPorts.controlMount = AutoMovieArchetypeLocalFrame.port(valveFrame, "support");
  const controlPorts: Record<string, IAutoMoviePartPort> = {
    root: AutoMovieArchetypeLocalFrame.port(valveFrame, "base"),
  };
  const controlSites: Record<string, Site> = {};
  addTube("control", controlPorts, "valve", "brass", valveRadius, valveProjection, [side, control, knob], [1, 0, 0], 0.5);
  addSite("control", controlPorts, controlSites, "controlFace", AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.sum([side, valveProjection]), control, knob], [1, 0, 0], [0, 0, 1]),
    radius: valveRadius,
  }));
  joins.control = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "controlMount"),
    AutoMovieArchetypePart.ref("control", "root"),
    [0, valveTurn],
  );
  controls.control = { joint: "control" };

  if (stream !== undefined) {
    const nozzle: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "anchor",
      uses: {
        anchor: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
            tip: AutoMovieArchetypeLocalFrame.port(
              AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.quantity("radius"), 0, 0], [0, 0, 0, 1]),
              "support",
            ),
          }),
        ),
        jet: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: {
              shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
              material: stream.material ?? "water",
              ...(stream.color === undefined ? {} : { color: stream.color }),
              weight: { type: "drawing" },
            },
            ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
          }),
        ),
      },
      joins: {
        jet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("anchor", "tip"), AutoMovieArchetypePart.ref("jet", "origin")),
      },
      ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
    });
    const count = AutoMovieArchetypeMeasure.quantity("threads");
    const sprayRingCore: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "center",
      uses: {
        center: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
        })),
        water: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(nozzle), {
          shape: { type: "circle" },
          count,
          least: 0,
        }),
      },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("center", "base") },
      controls: {
        pouring: { channel: "pouring", enabled: AutoMovieArchetypeMeasure.gt(count, 0) },
      },
      rig: { channels: [{ id: "pouring", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
      outputs: [
        {
          channel: "pouring",
          factor: AutoMovieArchetypeMeasure.ratio(stream.flow, count),
          to: {
            type: "stream",
            part: "water",
            speed: stream.speed,
            falls: stream.falls,
          },
        } as IAutoMoviePartOutput,
      ],
    });
    const sprayRingFrame = AutoMovieArchetypeLocalFrame.facing([headX, spray, knob], [0, -1, 0], [1, 0, 0]);
    bodyPorts.sprayRingMount = AutoMovieArchetypeLocalFrame.port(sprayRingFrame, "support");
    uses.sprayRing = AutoMovieArchetypePart.use(sprayRingCore, {
      draw: AutoMovieArchetypeDraw.draw({
        family: "showerHead",
        units: { threads: "", radius: "m" },
        limits: { threads: AutoMovieArchetypeDraw.limitCount(1, "Water runs in a thread.", MOST_COPIES) },
        unseeded: "midpoint",
      }),
      bindings: { threads, radius: AutoMovieArchetypeMeasure.product([ring, headRadius]) },
    });
    joins.sprayRing = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "sprayRingMount"),
      AutoMovieArchetypePart.ref("sprayRing", "base"),
    );
    controls.pouring = AutoMovieArchetypePart.ref("sprayRing", "pouring");
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  uses.control = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(controlPorts, controlSites));

  const numeric: Record<string, number> = {};
  const bindings: Record<string, Measure> = {};
  for (const [k, v] of Object.entries({
    interior: usePublished || stated.interior !== undefined ? interior : undefined,
    seat: usePublished || stated.seat !== undefined ? seatHeight : undefined,
    seatDepth: usePublished || stated.seatDepth !== undefined ? seatDepth : undefined,
    control: usePublished || stated.control !== undefined ? controlHeight : undefined,
    wall, wallHeight, threshold, seatThickness, seatGap,
    valveRadius, valveProjection, valveTurn, sprayHeight, sprayReach,
    headRadius, headThickness, armRadius, drainRadius, drainRise, mass,
  })) {
    if (typeof v === "number") numeric[k] = v;
    else if (v !== undefined) bindings[k] = v;
  }
  const reqShower = (key: string) =>
    AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeShower.Dimension>("m", 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    bindings,
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeShower.Dimension>({
      family: "shower",
      units: {
        interior: "m", wall: "m", wallHeight: "m", threshold: "m",
        seat: "m", seatDepth: "m", seatThickness: "m", seatGap: "m",
        control: "m", valveRadius: "m", valveProjection: "m", valveTurn: "degrees",
        sprayHeight: "m", sprayReach: "m", headRadius: "m", headThickness: "m",
        armRadius: "m", drainRadius: "m", drainRise: "m", mass: "kg",
      },
      fixed: numeric,
      ...(usePublished ? { bands } : {}),
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {
              limits: {
                threshold: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeShower.Dimension>("m", 0, 0.013, "608.7, a transfer shower threshold is at most 1/2 in (13 mm).", { open: "minimum" }),
                seatGap: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeShower.Dimension>("m", 0, 0.075, "610.3, the seat stops at most 3 in (75 mm) short of the entry."),
              },
            },
            specimen: {
              limits: {
                interior: reqShower("interior"),
                threshold: reqShower("threshold"),
                seatGap: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeShower.Dimension>("m", 0, "interior", "The seat must have positive length inside the shower.", { open: "maximum" }),
                seat: reqShower("seat"),
                seatDepth: reqShower("seatDepth"),
                control: reqShower("control"),
              },
            },
          },
        },
      },
      limits: {
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The shower has a mass."),
      },
      constraints: [
        { terms: { interior: 1, seatDepth: -1, valveProjection: -1 }, minimum: 0, open: "minimum", reason: "The stall has room between its seat and its valve." },
      ],
    }),
    uses,
    joins,
    ports,
    sites,
    controls,
    totalKg: mass,
  });
}
