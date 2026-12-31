import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeFloorCushion } from "../../../templates/furniture/AutoMovieArchetypeFloorCushion";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/** Declare a zabuton, a pouf or a slumped bean bag with its back bolster. */
import { FLOOR_CUSHION_CONSTANTS } from "./FLOOR_CUSHION_CONSTANTS";

export function declareFloorCushionPart(
  params: AutoMovieArchetypeFloorCushion.IPartParams = {},
  defaults: typeof FLOOR_CUSHION_CONSTANTS.build = FLOOR_CUSHION_CONSTANTS.build,
  profile: AutoMovieArchetypeFloorCushion.IProfile = FLOOR_CUSHION_CONSTANTS.profile,
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "zabuton";
  if (kind === "zabuton") return zabuton(params, defaults.pinch);
  if (kind === "pouf") return pouf(params, defaults.handleFree);
  return beanBag(params, defaults.handleFree, profile);
}

function zabuton(
  p: AutoMovieArchetypeFloorCushion.IPartParams,
  defaultPinch: number,
): IAutoMoviePartAssembly {
  const width: Measure = p.width ?? 0.55;
  const length: Measure = p.length ?? 0.59;
  const thickness: Measure = p.thickness ?? 0.08;
  const seam: Measure | undefined = p.seam;
  const pinch = p.build?.pinch ?? defaultPinch;
  const middle: Measure = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const polyester = {
    ...AutoMovieArchetypeMatter.weighed("polyester"),
    ...(p.colors?.cover === undefined ? {} : { color: p.colors.cover }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  uses["body-cushion"] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      ...polyester,
      shape: { type: "box", width, height: thickness, depth: length },
      weight: { type: "allocated", share: 1 },
    },
    ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    ...(p.squeeze === undefined ? {} : { yields: p.squeeze }),
    ...(p.drawings?.["body-cushion"] !== undefined
      ? { drawing: p.drawings["body-cushion"] }
      : seam === undefined
        ? {}
        : {
            drawing: {
              type: "finish" as const,
              bodies: [{ form: { type: "block" as const, edge: seam } }],
            },
          }),
  }));
  bodyPorts["solid-cushion"] = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.quaternion([0, middle, 0], [0, 0, 0, 1]),
    "support",
  );
  joins["body-cushion"] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "solid-cushion"),
    AutoMovieArchetypePart.ref("body-cushion", "origin"),
  );
  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("seat", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, thickness, AutoMovieArchetypeMeasure.product([0.25, length])],
      [0, 1, 0],
      [1, 0, 0],
    ),
    width: AutoMovieArchetypeMeasure.product([0.5, width]),
    depth: AutoMovieArchetypeMeasure.product([0.5, length]),
  }));
  addSite("edgeGrip", AutoMovieArchetypeContact.ledge({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [AutoMovieArchetypeMeasure.product([pinch, width]), middle, 0],
      [1, 0, 0],
      [0, 0, 1],
    ),
    length: AutoMovieArchetypeMeasure.product([0.5, length]),
    thickness,
  }));
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: p.mass ?? 1,
  });
}

function pouf(
  p: AutoMovieArchetypeFloorCushion.IPartParams,
  defaultFree: number,
): IAutoMoviePartAssembly {
  const diameter: Measure = p.diameter ?? 0.55;
  const height: Measure = p.height ?? 0.35;
  const edgeRadius: Measure = p.edgeRadius ?? 0.1;
  const handleSpan: Measure = p.handleSpan ?? 0.2;
  const handleReach: Measure = p.handleReach ?? 0.06;
  const handleThickness: Measure = p.handleThickness ?? 0.02;
  const free = p.build?.handleFree ?? defaultFree;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const flat: Measure = AutoMovieArchetypeMeasure.difference(radius, edgeRadius);
  return cushionWithHandle({
    p,
    mass: p.mass ?? 5,
    solids: {
      cushion: {
        material: "polyurethaneFoam",
        share: 20,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, round: { radius: edgeRadius } },
            { y: height, outer: radius, round: { radius: edgeRadius } },
          ],
        },
        yields: p.squeeze,
      },
    },
    handleY: AutoMovieArchetypeMeasure.product([0.5, height]),
    radius,
    handleSpan,
    handleReach,
    handleThickness,
    free,
    sites: {
      seat: AutoMovieArchetypeContact.seat({
        frame: AutoMovieArchetypeLocalFrame.facing([0, height, flat], [0, 1, 0], [1, 0, 0]),
        width: AutoMovieArchetypeMeasure.product([2, flat]),
        depth: AutoMovieArchetypeMeasure.product([2, flat]),
      }),
    },
  });
}

function beanBag(
  p: AutoMovieArchetypeFloorCushion.IPartParams,
  defaultFree: number,
  profile: AutoMovieArchetypeFloorCushion.IProfile,
): IAutoMoviePartAssembly {
  const diameter: Measure = p.diameter ?? 0.9;
  const height: Measure = p.height ?? 0.3;
  const bolsterHeight: Measure = p.bolsterHeight ?? 0.5;
  const bolsterDepth: Measure = p.bolsterDepth ?? 0.3;
  const handleSpan: Measure = p.handleSpan ?? 0.2;
  const handleReach: Measure = p.handleReach ?? 0.06;
  const handleThickness: Measure = p.handleThickness ?? 0.02;
  const slump = p.slump ?? profile;
  const free = p.build?.handleFree ?? defaultFree;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const brimShare = slump.above.length === 0 ? slump.seam.out : slump.above[slump.above.length - 1]!.out;
  const brim: Measure = AutoMovieArchetypeMeasure.product([brimShare, radius]);
  const roll: Measure = AutoMovieArchetypeMeasure.product([0.5, bolsterDepth]);
  const axisY: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.sum([height, AutoMovieArchetypeMeasure.product([0.5, bolsterHeight])]),
    roll,
  );
  const axisZ: Measure = AutoMovieArchetypeMeasure.difference(roll, radius);
  const bag = (outline: readonly AutoMovieArchetypeFloorCushion.ISlump[]) => ({
    type: "tube" as const,
    stations: outline.map(({ up, out }) => ({
      y: AutoMovieArchetypeMeasure.product([up, height]),
      outer: AutoMovieArchetypeMeasure.product([out, radius]),
    })),
  });
  const bolsterSolid = {
    material: "polyester" as const,
    share: 1,
    shape: {
      type: "tube" as const,
      stations: [
        { y: 0, outer: roll, round: { radius: AutoMovieArchetypeMeasure.product([0.5, roll]) } },
        { y: AutoMovieArchetypeMeasure.product([2, brim]), outer: roll, round: { radius: AutoMovieArchetypeMeasure.product([0.5, roll]) } },
      ],
    },
    at: [AutoMovieArchetypeMeasure.product([-1, brim]), axisY, axisZ] as Point,
    out: [1, 0, 0] as const,
  };
  const bolsterSites = {
    seat: AutoMovieArchetypeContact.seat({
      frame: AutoMovieArchetypeLocalFrame.facing([0, height, brim], [0, 1, 0], [1, 0, 0]),
      width: AutoMovieArchetypeMeasure.product([2, brim]),
      depth: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([brim, radius]), bolsterDepth),
    }),
    backBolster: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([0, axisY, AutoMovieArchetypeMeasure.sum([axisZ, roll])], [0, 0, 1], [1, 0, 0]),
      width: brim,
      depth: roll,
    }),
  };
  const laden = p.laden;
  const ladenSunk: Measure | undefined = laden === undefined
    ? undefined
    : AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.difference(1, laden.at(-1)?.up ?? 1),
        height,
      ]);
  const sinkRange: Measure | undefined = p.sink ?? ladenSunk;
  if (sinkRange === undefined) {
    return cushionWithHandle({
      p,
      mass: p.mass ?? 6,
      solids: {
        belly: { material: "polyester", share: 3, shape: bag([...slump.below, slump.seam]) },
        crown: { material: "polyester", share: 3, shape: bag([slump.seam, ...slump.above]), yields: p.squeeze },
        bolster: bolsterSolid,
      },
      handleY: AutoMovieArchetypeMeasure.product([slump.seam.up, height]),
      radius,
      handleSpan,
      handleReach,
      handleThickness,
      free,
      sites: bolsterSites,
    });
  }
  return cushionWithHandle({
    p,
    mass: p.mass ?? 6,
    solids: {
      belly: { material: "polyester", share: 3, shape: bag([...slump.below, slump.seam]) },
    },
    handleY: AutoMovieArchetypeMeasure.product([slump.seam.up, height]),
    radius,
    handleSpan,
    handleReach,
    handleThickness,
    free,
    sites: {},
    sink: {
      range: sinkRange,
      loadChannel: laden !== undefined,
      height,
      solids: {
        crown: { material: "polyester", share: 3, shape: bag([slump.seam, ...slump.above]), yields: p.squeeze },
        bolster: bolsterSolid,
      },
      sites: bolsterSites,
    },
  });
}

interface ISolidSpec {
  readonly material: AutoMovieArchetypeMatter.Kind;
  readonly share: number;
  readonly shape: IAutoMoviePartLeaf["element"]["shape"];
  readonly yields?: IAutoMovieModelYieldSqueeze;
  readonly at?: Point;
  readonly out?: readonly [number, number, number];
}

function cushionWithHandle(input: {
  readonly p: AutoMovieArchetypeFloorCushion.IPartParams;
  readonly mass: number;
  readonly solids: Readonly<Record<string, ISolidSpec>>;
  readonly handleY: Measure;
  readonly radius: Measure;
  readonly handleSpan: Measure;
  readonly handleReach: Measure;
  readonly handleThickness: Measure;
  readonly free: number;
  readonly sites: Readonly<Record<string, Site>>;
  readonly sink?: {
    readonly range: Measure;
    readonly loadChannel?: boolean;
    readonly height: Measure;
    readonly solids: Readonly<Record<string, ISolidSpec>>;
    readonly sites: Readonly<Record<string, Site>>;
  };
}): IAutoMoviePartAssembly {
  const coverColor = input.p.colors?.cover;
  const handleColor = input.p.colors?.handle;
  const polyester = {
    ...AutoMovieArchetypeMatter.weighed("polyester"),
    ...(handleColor === undefined ? {} : { color: handleColor }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const mountSolid = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    key: string,
    spec: ISolidSpec,
  ): void => {
    const id = `${member}-${key}`;
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed(spec.material),
        ...(coverColor === undefined ? {} : { color: coverColor }),
        shape: spec.shape,
        weight: { type: "allocated", share: spec.share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(spec.yields === undefined ? {} : { yields: spec.yields }),
      ...(input.p.drawings?.[id] === undefined ? {} : { drawing: input.p.drawings[id] }),
    }));
    const at = spec.at ?? [0, 0, 0];
    memberPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      spec.out === undefined
        ? AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1])
        : AutoMovieArchetypeLocalFrame.facing(at, spec.out, [0, 1, 0]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(member, `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  for (const [key, spec] of Object.entries(input.solids)) mountSolid("body", bodyPorts, key, spec);

  const thick: Measure = AutoMovieArchetypeMeasure.product([0.5, input.handleThickness]);
  const out: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.sum([input.radius, input.handleReach]),
    thick,
  );
  const sewn: Measure = AutoMovieArchetypeMeasure.product([0.9, input.radius]);
  const end: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.product([input.free, input.handleSpan])]);
  const root: Measure = AutoMovieArchetypeMeasure.product([0.5, input.handleSpan]);
  const addBar = (key: string, from: Point, to: Point): void => {
    const id = `body-${key}`;
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypeBar.between({
      matter: { ...polyester, weight: { type: "allocated", share: 0.05 } },
      from,
      to,
      radius: thick,
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "base"),
    );
  };
  addBar("handle", [out, input.handleY, AutoMovieArchetypeMeasure.product([-1, end])], [out, input.handleY, end]);
  addBar("handleFore", [sewn, input.handleY, root], [out, input.handleY, end]);
  addBar("handleRear", [sewn, input.handleY, AutoMovieArchetypeMeasure.product([-1, root])], [out, input.handleY, AutoMovieArchetypeMeasure.product([-1, end])]);

  const publish = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    memberSites: Record<string, Site>,
    key: string,
    site: Site,
  ): void => {
    memberPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    memberSites[key] = site;
    const ref = AutoMovieArchetypePart.ref(member, key);
    ports[key] = ref;
    sites[key] = ref;
  };
  for (const [key, site] of Object.entries(input.sites)) publish("body", bodyPorts, bodySites, key, site);
  publish("body", bodyPorts, bodySites, "edgeGrip", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([out, input.handleY, 0], [1, 0, 0], [0, 0, 1]),
    length: AutoMovieArchetypeMeasure.product([2, end]),
    radius: thick,
  }));

  if (input.sink !== undefined) {
    const sinkPorts: Record<string, IAutoMoviePartPort> = {
      root: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.facing([0, input.sink.height, 0], [0, -1, 0], [0, 0, 1]),
        "base",
      ),
    };
    const sinkSites: Record<string, Site> = {};
    for (const [key, spec] of Object.entries(input.sink.solids)) mountSolid("bolsterSink", sinkPorts, key, spec);
    for (const [key, site] of Object.entries(input.sink.sites)) publish("bolsterSink", sinkPorts, sinkSites, key, site);
    bodyPorts.sinkMount = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, input.sink.height, 0], [0, -1, 0], [0, 0, 1]),
      "support",
    );
    joins.bolsterSink = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("body", "sinkMount"),
      AutoMovieArchetypePart.ref("bolsterSink", "root"),
      [0, input.sink.range],
      input.sink.loadChannel ? { drive: "follower" } : undefined,
    );
    controls.bolsterSink = { joint: "bolsterSink" };
    if (input.sink.loadChannel) controls.load = { channel: "load" };
    uses.bolsterSink = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(sinkPorts, sinkSites));
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    ...(Object.keys(controls).length === 0 ? {} : { controls }),
    ...(input.sink?.loadChannel
      ? {
          rig: {
            channels: [{ id: "load", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
            couplings: [
              {
                type: "table" as const,
                id: "settling",
                leader: { of: "load" },
                follower: { of: "bolsterSink" },
                rows: [
                  { leader: 0, follower: 0 },
                  { leader: 1, follower: input.sink.range },
                ],
              },
            ],
          },
        }
      : {}),
    totalKg: input.mass,
  });
}
