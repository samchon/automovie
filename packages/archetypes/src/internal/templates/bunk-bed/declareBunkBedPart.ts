import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeBunkBed } from "../../../templates/furniture/AutoMovieArchetypeBunkBed";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const BUILD = {
  post: 0.05,
  bar: 0.03,
  base: 0.03,
  guardMattress: 0.19,
  guardRise: 0.13,
  guardGap: 0.38,
  rung: 0.03,
  rungSpacing: 0.3,
  gripSide: 0.03,
  gripEnd: 0.15,
} as const;

/** Declare two mattresses between four posts, with upper guards and a ladder. */
export function declareBunkBedPart(
  params: AutoMovieArchetypeBunkBed.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, rungs = 4, mass = 55, squeeze, drawings, ...stated } = params;
  const build = { ...BUILD, ...own };
  const width: Measure = stated.width ?? 0.9;
  const length: Measure = stated.length ?? 2;
  const height: Measure = stated.height ?? 1.57;
  const thickness: Measure = stated.thickness ?? 0.15;
  const overallLength: Measure = stated.overallLength ?? 2.06;
  const overallWidth: Measure = stated.overallWidth ?? 0.97;
  const gap: Measure = stated.gap ?? 0.91;
  const clearance: Measure = stated.clearance ?? 0.2;

  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const postX: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(overallWidth, build.post),
  ]);
  const postZ: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(overallLength, build.post),
  ]);
  const upper: Measure = AutoMovieArchetypeMeasure.sum([clearance, gap]);
  const guard: Measure = AutoMovieArchetypeMeasure.sum([
    upper,
    AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.sum([build.guardMattress, build.guardRise]),
      AutoMovieArchetypeMeasure.product([0.5, build.bar]),
    ),
  ]);
  const rail: Measure = AutoMovieArchetypeMeasure.product([2, postZ]);
  const ladderX: Measure = AutoMovieArchetypeMeasure.sum([
    postX,
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(build.post, build.rung)]),
  ]);
  const stileZ: Measure = AutoMovieArchetypeMeasure.difference(postZ, build.guardGap);
  const step: Measure = AutoMovieArchetypeMeasure.difference(
    build.guardGap,
    AutoMovieArchetypeMeasure.product([0.5, build.post]),
  );
  const pine = AutoMovieArchetypeMatter.weighed("pine");
  const foam = AutoMovieArchetypeMatter.weighed("polyurethaneFoam");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = {};

  const addBlock = (
    key: string,
    matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>,
    low: Point,
    high: Point,
    share: number,
    yields?: IAutoMoviePartLeaf["yields"],
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
      ...(yields === undefined ? {} : { yields }),
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  const addTube = (
    key: string,
    radius: Measure,
    lengthAlong: Measure,
    at: Point,
    out: readonly [number, number, number],
    share: number,
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...pine,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: lengthAlong, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing(at, out, out[0] !== 0 ? [0, 0, 1] : [1, 0, 0]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  uses["body-post"] = AutoMovieArchetypePart.repeat(
    AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...pine,
        shape: { type: "box", width: build.post, height, depth: build.post },
        weight: { type: "allocated", share: 2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawings?.["body-post"] === undefined ? {} : { drawing: drawings["body-post"] }),
    })),
    [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
  );
  const postY: Measure = AutoMovieArchetypeMeasure.product([0.5, height]);
  for (const [copy, sx, sz] of [
    ["frontLeft", postX, postZ],
    ["frontRight", AutoMovieArchetypeMeasure.product([-1, postX]), postZ],
    ["rearLeft", postX, AutoMovieArchetypeMeasure.product([-1, postZ])],
    ["rearRight", AutoMovieArchetypeMeasure.product([-1, postX]), AutoMovieArchetypeMeasure.product([-1, postZ])],
  ] as const) {
    bodyPorts[`solid-post-${copy}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([sx, postY, sz], [0, 0, 0, 1]),
      "support",
    );
    joins[`body-post-${copy}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-post-${copy}`),
      AutoMovieArchetypePart.ref("body-post", "origin", copy),
    );
  }

  addBlock("baseLower", pine, [AutoMovieArchetypeMeasure.product([-1, x]), AutoMovieArchetypeMeasure.difference(clearance, build.base), AutoMovieArchetypeMeasure.product([-1, z])], [x, clearance, z], 11);
  addBlock("baseUpper", pine, [AutoMovieArchetypeMeasure.product([-1, x]), AutoMovieArchetypeMeasure.difference(upper, build.base), AutoMovieArchetypeMeasure.product([-1, z])], [x, upper, z], 11);
  addBlock("mattressLower", foam, [AutoMovieArchetypeMeasure.product([-1, x]), clearance, AutoMovieArchetypeMeasure.product([-1, z])], [x, AutoMovieArchetypeMeasure.sum([clearance, thickness]), z], 11, squeeze);
  addBlock("mattressUpper", foam, [AutoMovieArchetypeMeasure.product([-1, x]), upper, AutoMovieArchetypeMeasure.product([-1, z])], [x, AutoMovieArchetypeMeasure.sum([upper, thickness]), z], 11, squeeze);
  addTube("guardLeft", AutoMovieArchetypeMeasure.product([0.5, build.bar]), AutoMovieArchetypeMeasure.difference(rail, build.guardGap), [postX, guard, AutoMovieArchetypeMeasure.product([-1, postZ])], [0, 0, 1], 0.8);
  addTube("guardRight", AutoMovieArchetypeMeasure.product([0.5, build.bar]), rail, [AutoMovieArchetypeMeasure.product([-1, postX]), guard, AutoMovieArchetypeMeasure.product([-1, postZ])], [0, 0, 1], 0.8);
  addTube("ladder", AutoMovieArchetypeMeasure.product([0.5, build.rung]), guard, [ladderX, 0, stileZ], [0, 1, 0], 0.5);

  const rungRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, build.rung]);
  const rungGrip = AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, step]), 0], [0, 0, 1], [0, 1, 0]);
  uses.rungs = AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
    member: AutoMovieArchetypePart.leaf({
      element: {
        ...pine,
        shape: { type: "tube", stations: [{ y: 0, outer: rungRadius, inner: 0 }, { y: step, outer: rungRadius, inner: 0 }] },
        weight: { type: "allocated", share: 0.15 },
      },
      ports: { grip: AutoMovieArchetypeLocalFrame.port(rungGrip, "support") },
      sites: {
        grip: AutoMovieArchetypeContact.grip({
          frame: rungGrip,
          length: step,
          radius: rungRadius,
        }),
      },
      ...(drawings?.["body-rung"] === undefined ? {} : { drawing: drawings["body-rung"] }),
    }),

      course: {
        shape: { type: "line", along: "x", align: "min", length: upper, space: "around" },
        count: rungs,
        first: 0,
      },
    publish: { ports: { grip: "grip" }, sites: { grip: "grip" } },
  }));
  bodyPorts.rungMount = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.facing([ladderX, 0, stileZ], [0, 0, 1], [0, 1, 0]),
    "support",
  );
  joins.rungs = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "rungMount"),
    AutoMovieArchetypePart.ref("rungs", "base"),
  );

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("top", AutoMovieArchetypeContact.top({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([clearance, thickness]), 0], [0, 1, 0], [1, 0, 0]),
    width,
    depth: length,
  }));
  addSite("leftSide", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([x, AutoMovieArchetypeMeasure.sum([clearance, thickness]), 0], [0, 1, 0], [0, 0, -1]),
    width: length,
    depth: x,
  }));
  addSite("rightSide", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, x]), AutoMovieArchetypeMeasure.sum([clearance, thickness]), 0], [0, 1, 0], [0, 0, 1]),
    width: length,
    depth: x,
  }));
  addSite("upperTop", AutoMovieArchetypeContact.top({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([upper, thickness]), 0], [0, 1, 0], [1, 0, 0]),
    width,
    depth: length,
  }));
  addSite("guardGrip", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, postX]), guard, 0], [-1, 0, 0], [0, 0, 1]),
    length: rail,
    radius: AutoMovieArchetypeMeasure.product([0.5, build.bar]),
  }));
  addSite("ladderGrip", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([ladderX, AutoMovieArchetypeMeasure.product([0.5, guard]), stileZ], [1, 0, 0], [0, 1, 0]),
    length: guard,
    radius: rungRadius,
  }));
  const gripX: Measure = AutoMovieArchetypeMeasure.difference(x, build.gripSide);
  const gripZ: Measure = AutoMovieArchetypeMeasure.difference(z, build.gripEnd);
  const gripY: Measure = AutoMovieArchetypeMeasure.difference(clearance, AutoMovieArchetypeMeasure.product([0.5, build.base]));
  const gripLen: Measure = AutoMovieArchetypeMeasure.product([2, build.gripEnd]);
  for (const [name, side, end] of [
    ["frontLeftGrip", 1, 1],
    ["frontRightGrip", -1, 1],
    ["rearLeftGrip", 1, -1],
    ["rearRightGrip", -1, -1],
  ] as const) {
    addSite(name, AutoMovieArchetypeContact.ledge({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [AutoMovieArchetypeMeasure.product([side, gripX]), gripY, AutoMovieArchetypeMeasure.product([end, gripZ])],
        [0, -1, 0],
        [0, 0, 1],
      ),
      length: gripLen,
      thickness: build.base,
    }));
  }
  sites.rung = { use: "rungs", name: "grip", each: "copy" };
  ports.rung = { use: "rungs", name: "grip", each: "copy" };

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: mass,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [
          ["leftSide", "rightSide"],
          ["frontLeftGrip", "frontRightGrip"],
          ["rearLeftGrip", "rearRightGrip"],
        ],
      })],
    },
  });
}
