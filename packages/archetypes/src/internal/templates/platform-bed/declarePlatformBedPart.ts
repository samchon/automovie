import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypePlatformBed } from "../../../templates/furniture/AutoMovieArchetypePlatformBed";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const INCH = 0.0254;

/** Declare a mattress on a base before a headboard, on feet where their height is stated. */
import { PLATFORM_BED_CONSTANTS } from "./PLATFORM_BED_CONSTANTS";

export function declarePlatformBedPart(
  params: AutoMovieArchetypePlatformBed.IPartParams = {},
  defaults: typeof PLATFORM_BED_CONSTANTS.build = PLATFORM_BED_CONSTANTS.build,
  reference: typeof PLATFORM_BED_CONSTANTS.reference = PLATFORM_BED_CONSTANTS.reference,
): IAutoMoviePartAssembly {
  const { kind = "single", build: own, footHeight, mass, squeeze, drawings, ...stated } = params;
  const build = { ...defaults, ...own };
  const width: Measure = stated.width ?? (kind === "single" ? 0.9 : 1.35);
  const length: Measure = stated.length ?? 1.9;
  const height: Measure = stated.height ?? 27 * INCH;
  const thickness: Measure = stated.thickness ?? 0.2;
  const usual = reference[kind].mass;
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const rear: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const support: Measure = AutoMovieArchetypeMeasure.difference(height, thickness);
  const raised = footHeight !== undefined;
  const underside: Measure = raised ? AutoMovieArchetypeMeasure.sum([footHeight, build.sideBoardDrop]) : 0;
  const pine = AutoMovieArchetypeMatter.weighed("pine");
  const foam = AutoMovieArchetypeMatter.weighed("polyurethaneFoam");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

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
      ...(yields === undefined ? {} : { yields }),
      ...(drawing === undefined ? {} : { drawing }),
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

  addBlock("mattress", foam, [AutoMovieArchetypeMeasure.product([-1, x]), support, rear], [x, height, z], 10, squeeze);
  addBlock("base", pine, [AutoMovieArchetypeMeasure.product([-1, x]), underside, rear], [x, support, z], 24);
  addBlock(
    "headboard",
    pine,
    [AutoMovieArchetypeMeasure.product([-1, x]), 0, AutoMovieArchetypeMeasure.difference(rear, build.headboardThickness)],
    [x, AutoMovieArchetypeMeasure.sum([height, build.headboardRise]), rear],
    6,
  );
  if (raised) {
    addBlock("boardLeft", pine, [AutoMovieArchetypeMeasure.difference(x, build.sideBoard), footHeight, rear], [x, underside, z], 1.2);
    addBlock("boardRight", pine, [AutoMovieArchetypeMeasure.product([-1, x]), footHeight, rear], [AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, x]), build.sideBoard]), underside, z], 1.2);
    uses["body-foot"] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...pine,
          shape: { type: "tube", stations: [{ y: 0, outer: build.footRadius, inner: 0 }, { y: underside, outer: build.footRadius, inner: 0 }] },
          weight: { type: "allocated", share: 0.3 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
      [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
    );
    const footX: Measure = AutoMovieArchetypeMeasure.difference(x, build.footInset);
    const footZ: Measure = AutoMovieArchetypeMeasure.difference(z, build.footInset);
    for (const [copy, sx, sz] of [
      ["frontLeft", footX, footZ],
      ["frontRight", AutoMovieArchetypeMeasure.product([-1, footX]), footZ],
      ["rearLeft", footX, AutoMovieArchetypeMeasure.product([-1, footZ])],
      ["rearRight", AutoMovieArchetypeMeasure.product([-1, footX]), AutoMovieArchetypeMeasure.product([-1, footZ])],
    ] as const) {
      bodyPorts[`solid-foot-${copy}`] = AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion([sx, 0, sz], [0, 0, 0, 1]),
        "support",
      );
      joins[`body-foot-${copy}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", `solid-foot-${copy}`),
        AutoMovieArchetypePart.ref("body-foot", "origin", copy),
      );
    }
  }

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("top", AutoMovieArchetypeContact.top({
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
    width,
    depth: length,
  }));
  addSite("leftSide", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([x, height, 0], [0, 1, 0], [0, 0, -1]),
    width: length,
    depth: x,
  }));
  addSite("rightSide", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, x]), height, 0], [0, 1, 0], [0, 0, 1]),
    width: length,
    depth: x,
  }));
  if (raised) {
    const gripX: Measure = AutoMovieArchetypeMeasure.difference(x, AutoMovieArchetypeMeasure.product([0.5, build.sideBoard]));
    const gripY: Measure = AutoMovieArchetypeMeasure.sum([footHeight, AutoMovieArchetypeMeasure.product([0.5, build.sideBoard])]);
    const gripZ: Measure = AutoMovieArchetypeMeasure.difference(z, build.gripInset);
    const gripLen: Measure = AutoMovieArchetypeMeasure.product([2, build.gripInset]);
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
        thickness: build.sideBoard,
      }));
    }
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: mass ?? usual,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [
          ["leftSide", "rightSide"],
          ...(raised
            ? ([["frontLeftGrip", "frontRightGrip"], ["rearLeftGrip", "rearRightGrip"]] as const)
            : []),
        ],
      })],
    },
  });
}
