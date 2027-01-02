import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldCord,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const GIVEN = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([2, Math.PI]), 1);
const RING_DRAWING = AutoMovieArchetypeFinish.ring({
  section: [
    [0.5, 0], [0.75, 0.067], [0.933, 0.25], [1, 0.5],
    [0.933, 0.75], [0.75, 0.933], [0.5, 1], [0.25, 0.933],
    [0.067, 0.75], [0, 0.5], [0.067, 0.25], [0.25, 0.067],
  ],
});

/** Declare a lariat with loop morph, coupled close/draw slides, coils, and optional yielding cord matter. */
export function declareLariatPart(input: {
  readonly length?: M;
  readonly diameter?: M;
  readonly loop?: M;
  readonly spoke?: M;
  readonly hondoLength?: M;
  readonly coilRadius?: M;
  readonly slack?: M;
  readonly holdLength?: M;
  readonly turns?: number;
  readonly lengths?: number;
  readonly massKg?: M;
  readonly matter?: IAutoMovieModelYieldCord["matter"];
  readonly colors?: Readonly<Partial<Record<"hondo" | "rope", string>>>;
} = {}): IAutoMoviePartAssembly {
  const diameter = input.diameter ?? 0.009525;
  const loop = input.loop ?? 1.2;
  const spoke = input.spoke ?? 0.9;
  const hondoLength = input.hondoLength ?? 0.06;
  const coilRadius = input.coilRadius ?? 0.18;
  const slack = input.slack ?? 0.1;
  const holdLength = input.holdLength ?? 0.12;
  const turns = input.turns ?? 5;
  const lengths = input.lengths ?? 16;
  const massKg = input.massKg ?? 0.6;
  const colors = { hondo: "#b09a70", rope: "#c9b48a", ...input.colors };
  const matter = input.matter;

  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const loopRadius = AutoMovieArchetypeMeasure.product([0.5, loop]);
  const hondoRadius = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(hondoLength, diameter)]);
  const closeTravel = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(loop, hondoLength)]);
  const handZ = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([loop, hondoLength])]), spoke]);
  const coilZ = AutoMovieArchetypeMeasure.sum([handZ, AutoMovieArchetypeMeasure.sum([slack, coilRadius])]);
  const hondoY = AutoMovieArchetypeMeasure.sum([hondoRadius, radius]);
  const tailZ = AutoMovieArchetypeMeasure.sum([loopRadius, AutoMovieArchetypeMeasure.product([0.5, hondoLength])]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const cord = matter === undefined ? {} : { yields: { type: "cord" as const, matter } };
  const rope = { material: "fabric", color: colors.rope, weight: { type: "allocated" as const } };

  const rounds = { name: "lengths", value: lengths, least: 4, reason: "The rope bends round a ring in straight lengths." };
  const coilsCount = { name: "turns", value: turns, least: 1, reason: "The rope left over lies in a coil." };

  const hondoLeaf = AutoMovieArchetypePart.leaf({
    element: { shape: { type: "torus", radius: hondoRadius, tube: radius }, material: "fabric", color: colors.hondo, weight: { type: "allocated" } },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: RING_DRAWING,
  });
  const coilLeaf = AutoMovieArchetypePart.leaf({
    element: { ...rope, shape: { type: "torus", radius: coilRadius, tube: radius, segments: lengths } },
    ports: {},
    ...cord,
    drawing: RING_DRAWING,
  });
  const stack = AutoMovieArchetypePart.assemble({
    base: "anchor",
    uses: {
      anchor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: { frame: identity, accepts: "base" } })),
      "spokeAndCoils/coil": AutoMovieArchetypePart.use(coilLeaf, {
        course: { shape: { type: "line", along: "y", align: "min", space: "around", length: AutoMovieArchetypeMeasure.product([turns, diameter]) }, count: turns, first: 0 },
      }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
  });
  const ring = (size: M) => ({ type: "torus" as const, radius: size, tube: radius, segments: lengths });
  const opening = AutoMovieArchetypePart.leaf({
    element: { ...rope, shape: ring(loopRadius) },
    ports: {
      anchor: {
        frame: AutoMovieArchetypeLocalFrame.turns(
          matter === undefined ? [0, 0, 0] : [0, AutoMovieArchetypeMeasure.difference(hondoY, diameter), loopRadius],
          [],
        ),
        accepts: "base",
      },
    },
    ...cord,
    ...(matter === undefined ? {
      form: {
        control: "closing",
        follows: { solid: true, ports: true, mass: "kept" as const },
        rows: [{ at: 0 }, { at: 1, shape: ring(AutoMovieArchetypeMeasure.product([0.5, hondoLength])) }],
      },
    } : {}),
  });
  const strand = AutoMovieArchetypePart.leaf({
    element: {
      ...rope,
      shape: {
        type: "strut",
        radius,
        from: { part: null, offset: { y: hondoY, z: tailZ } },
        to: { part: null, offset: { y: radius, z: matter === undefined ? handZ : AutoMovieArchetypeMeasure.sum([handZ, slack]) } },
      },
    },
    ports: {
      anchor: {
        frame: AutoMovieArchetypeLocalFrame.turns(matter === undefined ? [0, radius, handZ] : [0, hondoY, tailZ], []),
        accepts: "base",
      },
    },
    ...cord,
  });

  const hondoSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, hondoY, loopRadius], [0, 0, 1], [1, 0, 0]) });
  const eyeSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, hondoY, loopRadius], []) });
  const tailSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, hondoY, tailZ], []) });
  const spokeSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.turns([0, radius, handZ], []), length: holdLength, radius: diameter });
  const loopSite = AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.turns([0, diameter, 0], []), radius: loopRadius });
  const coilSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.turns([0, radius, AutoMovieArchetypeMeasure.difference(coilZ, coilRadius)], []), length: holdLength, radius: AutoMovieArchetypeMeasure.product([turns, radius]) });

  const coilPort: IAutoMoviePartPort = { frame: coilSite.frame, accepts: "support" };
  const loopPort: IAutoMoviePartPort = { frame: loopSite.frame, accepts: "support" };
  const loopFrame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      hondoMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, hondoY, loopRadius], [{ axis: "x", degrees: -90 }]), accepts: "support" },
      spokeMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, radius, handZ], [{ axis: "x", degrees: 90 }]), accepts: "support" },
      loop: loopPort,
      ...(matter === undefined ? {} : { coils: coilPort, eye: { frame: eyeSite.frame, accepts: "support" }, tail: { frame: tailSite.frame, accepts: "support" }, spoke: { frame: spokeSite.frame, accepts: "support" } }),
    },
    {
      loop: loopSite,
      ...(matter === undefined ? {} : { hondo: hondoSite, eye: eyeSite, tail: tailSite, spoke: spokeSite, coils: coilSite }),
    },
  );

  const hondoFrame = AutoMovieArchetypePart.frame(
    {
      base: { frame: AutoMovieArchetypeLocalFrame.turns([0, hondoY, loopRadius], [{ axis: "x", degrees: -90 }]), accepts: "base" },
      meshMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, hondoY, loopRadius], [{ axis: "z", degrees: -90 }]), accepts: "support" },
      tail: { frame: tailSite.frame, accepts: "support" },
    },
    { hondo: hondoSite, eye: eyeSite, tail: tailSite },
  );
  const spokeFrame = AutoMovieArchetypePart.frame(
    {
      base: { frame: AutoMovieArchetypeLocalFrame.turns([0, radius, handZ], [{ axis: "x", degrees: 90 }]), accepts: "base" },
      spoke: { frame: spokeSite.frame, accepts: "support" },
      "mount/coils": { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, coilZ], []), accepts: "support" },
      coils: coilPort,
    },
    { spoke: spokeSite, coils: coilSite },
  );

  const uses: Record<string, IAutoMoviePartUse> = {
    loop: AutoMovieArchetypePart.use(loopFrame),
    strand: AutoMovieArchetypePart.use(strand),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("loop", "base") };
  const sites: Record<string, IAutoMoviePartAssembly.IRef> = {
    hondo: AutoMovieArchetypePart.ref(matter === undefined ? "hondo" : "loop", "hondo"),
    eye: AutoMovieArchetypePart.ref(matter === undefined ? "hondo" : "loop", "eye"),
    tail: AutoMovieArchetypePart.ref(matter === undefined ? "hondo" : "loop", "tail"),
    spoke: AutoMovieArchetypePart.ref(matter === undefined ? "spokeAndCoils" : "loop", "spoke"),
  };
  const rig: IAutoMoviePartAssembly["rig"] = matter === undefined ? {
    couplings: [{
      type: "sum",
      id: "ropeLength",
      terms: [
        { coordinate: { of: "draw" }, factor: 1 },
        { coordinate: { of: "close" }, factor: AutoMovieArchetypeMeasure.product([-1, GIVEN]) },
      ],
      range: { least: 0, most: 0 },
    }],
  } : undefined;

  if (matter === undefined) {
    uses.hondo = AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
      base: "hondoFrame",
      uses: { hondoFrame: AutoMovieArchetypePart.use(hondoFrame), hondo: AutoMovieArchetypePart.use(hondoLeaf) },
      joins: { hondo: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hondoFrame", "meshMount"), AutoMovieArchetypePart.ref("hondo", "base")) },
      ports: { base: AutoMovieArchetypePart.ref("hondoFrame", "base"), tail: AutoMovieArchetypePart.ref("hondoFrame", "tail") },
      sites: { hondo: AutoMovieArchetypePart.ref("hondoFrame", "hondo"), eye: AutoMovieArchetypePart.ref("hondoFrame", "eye"), tail: AutoMovieArchetypePart.ref("hondoFrame", "tail") },
    }));
    uses.spokeAndCoils = AutoMovieArchetypePart.use(spokeFrame);
    joins.close = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("loop", "hondoMount"), AutoMovieArchetypePart.ref("hondo", "base"), [0, closeTravel]);
    joins.draw = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("loop", "spokeMount"), AutoMovieArchetypePart.ref("spokeAndCoils", "base"), [0, AutoMovieArchetypeMeasure.product([GIVEN, closeTravel])], { drive: "follower" });
    joins.strand = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("spokeAndCoils", "spoke"), AutoMovieArchetypePart.ref("strand", "anchor"));
  } else {
    uses.hondoMesh = AutoMovieArchetypePart.use(hondoLeaf);
    joins.hondoMesh = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("loop", "hondoMount"), AutoMovieArchetypePart.ref("hondoMesh", "base"));
    joins.strand = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("loop", "tail"), AutoMovieArchetypePart.ref("strand", "anchor"));
  }

  const carrier = matter === undefined ? "spokeAndCoils" : "loop";
  const coilSiteRef = AutoMovieArchetypePart.ref(carrier, "coils");
  const stackBody: IAutoMoviePartAssembly.IGroupBody = {
    ports: { coils: coilSiteRef },
    sites: { coils: coilSiteRef },
    ...(matter === undefined ? {
      uses: { coils: AutoMovieArchetypePart.use(stack) },
      joins: { coils: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(carrier, "mount/coils"), AutoMovieArchetypePart.ref("coils", "base")) },
    } : {
      uses: {
        coils: AutoMovieArchetypePart.use(stack, {
          course: { shape: { type: "line", along: "z", align: "min", length: AutoMovieArchetypeMeasure.product([2, coilZ]), space: "around" }, count: 1 },
        }),
      },
    }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "loop",
    uses,
    joins,
    groups: [{
      index: "length",
      count: rounds,
      empty: { groups: [{ index: "coil", count: coilsCount }] },
      atFirst: {
        uses: { "loop/loop": AutoMovieArchetypePart.use(opening) },
        joins: {
          opening: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("loop", matter === undefined ? "loop" : "eye"), AutoMovieArchetypePart.ref("loop/loop", "anchor")),
        },
        ports: { loop: AutoMovieArchetypePart.ref("loop", "loop") },
        sites: { loop: AutoMovieArchetypePart.ref("loop", "loop") },
        groups: [{ index: "coil", count: coilsCount, atFirst: stackBody }],
        ...(matter === undefined ? {
          controls: { closing: AutoMovieArchetypePart.ref("loop/loop", "closing") },
          rig: {
            couplings: [{
              type: "table" as const,
              id: "eyeRadius",
              leader: { of: "close" },
              follower: { of: "closing" },
              rows: [{ leader: 0, follower: 0 }, { leader: closeTravel, follower: 1 }],
            }],
          },
        } : {}),
      },
    }],
    ports,
    sites,
    ...(matter === undefined ? {
      controls: { close: { joint: "close" }, draw: { joint: "draw" } },
      lines: {
        given: {
          material: "fabric", color: colors.rope, radius: AutoMovieArchetypeMeasure.product([0.9, radius]),
          from: { at: AutoMovieArchetypePart.ref("hondo", "tail") },
          to: { at: AutoMovieArchetypePart.ref("spokeAndCoils", "spoke") },
        },
      },
    } : {}),
    ...(rig === undefined ? {} : { rig }),
    totalKg: massKg,
  });
}
